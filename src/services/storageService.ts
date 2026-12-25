import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from '../firebase';

const SERVER_CHUNK_SIZE = 512 * 1024; // 512 KB por bloque hacia el servidor local
const MAX_CLOUD_CHUNKS = 150;
export const MAX_CLOUD_PDF_SIZE = 50 * 1024 * 1024; // 50 MB máximo para subida al servidor
const FIRESTORE_PDF_PREFIX = 'firestore://archivos_pdf/';
const FETCH_TIMEOUT_MS = 25000;

const PDF_CACHE_DB = 'uptm_pdf_cache_v1';
const PDF_CACHE_STORE = 'pdfs';

export type ProjectPdfDownloadResult =
  | { status: 'external'; url: string }
  | { status: 'ok'; blob: Blob; filename: string; source: 'cache' | 'cloud' | 'server' }
  | { status: 'missing'; expectedFilename: string; reason: 'empty_url' | 'legacy_missing' | 'cloud_missing' };

function openPdfCacheDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const request = window.indexedDB.open(PDF_CACHE_DB, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(PDF_CACHE_STORE)) {
          database.createObjectStore(PDF_CACHE_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function savePdfToCache(key: string, blob: Blob, filename: string): Promise<void> {
  if (!key) return;
  const database = await openPdfCacheDb();
  if (!database) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = database.transaction(PDF_CACHE_STORE, 'readwrite');
      tx.objectStore(PDF_CACHE_STORE).put({ blob, filename, savedAt: Date.now() }, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function getPdfFromCache(key: string): Promise<{ blob: Blob; filename: string } | null> {
  if (!key) return null;
  const database = await openPdfCacheDb();
  if (!database) return null;
  return await new Promise((resolve) => {
    try {
      const tx = database.transaction(PDF_CACHE_STORE, 'readonly');
      const req = tx.objectStore(PDF_CACHE_STORE).get(key);
      req.onsuccess = () => {
        const val = req.result;
        if (val && val.blob instanceof Blob) {
          resolve({ blob: val.blob, filename: String(val.filename || 'documento.pdf') });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const blockSize = 0x2000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += blockSize) {
    const slice = bytes.subarray(i, i + blockSize);
    parts.push(String.fromCharCode(...slice));
  }
  return window.btoa(parts.join(''));
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = window.atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function parseFirestorePdfUrl(url: string): { fileId: string; filename: string } | null {
  const clean = String(url || '').trim();
  if (!clean.startsWith(FIRESTORE_PDF_PREFIX)) return null;
  const rest = clean.slice(FIRESTORE_PDF_PREFIX.length);
  const slashIdx = rest.indexOf('/');
  const fileId = (slashIdx >= 0 ? rest.slice(0, slashIdx) : rest).trim();
  if (!fileId || !/^[a-zA-Z0-9_-]{1,128}$/.test(fileId)) return null;
  let filename = 'proyecto.pdf';
  if (slashIdx >= 0) {
    try {
      const decoded = decodeURIComponent(rest.slice(slashIdx + 1)).trim();
      if (decoded) filename = decoded;
    } catch {
      filename = rest.slice(slashIdx + 1).trim() || 'proyecto.pdf';
    }
  }
  return { fileId, filename };
}

export function extractExpectedFilename(pdfUrl: string, fallbackId?: string): string {
  const clean = String(pdfUrl || '').trim();
  const parsedCloud = parseFirestorePdfUrl(clean);
  if (parsedCloud) {
    return parsedCloud.filename.toLowerCase().endsWith('.pdf')
      ? parsedCloud.filename
      : `${parsedCloud.filename}.pdf`;
  }
  if (clean) {
    try {
      const withoutQuery = decodeURIComponent(clean.split('?')[0]);
      const parts = withoutQuery.split('/');
      const base = (parts[parts.length - 1] || '').replace(/^\d+_/, '').trim();
      if (base) {
        return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
      }
    } catch {
      // Fallback below
    }
  }
  return `Proyecto_${fallbackId || 'completo'}.pdf`;
}

async function postUploadJson(payload: Record<string, any>) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch('/api/upload-chunk', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error(
        'STORAGE_ERROR: La sesión de vista previa expiró o devolvió HTML en lugar de JSON. Recarga la página e intenta subir el archivo nuevamente.'
      );
    }

    const data = await res.json();
    if (!res.ok) {
      throw new Error(`STORAGE_ERROR: ${data?.error || `Error del servidor (${res.status})`}`);
    }
    return data;
  } catch (err: any) {
    window.clearTimeout(timeoutId);
    if (err?.name === 'AbortError') {
      throw new Error('STORAGE_ERROR: Tiempo de espera agotado al subir un bloque al servidor.');
    }
    throw err;
  }
}

export const storageService = {
  isCloudPdfUrl(url?: string): boolean {
    return Boolean(url && parseFirestorePdfUrl(url));
  },

  async cacheProjectPdf(keys: string[], blob: Blob, filename: string): Promise<void> {
    const uniqueKeys = Array.from(new Set(keys.map((k) => String(k || '').trim()).filter(Boolean)));
    await Promise.all(uniqueKeys.map((k) => savePdfToCache(k, blob, filename)));
  },

  /**
   * Sube el PDF completo al servidor (/api/upload-chunk -> uploads/proyectos/) y lo guarda
   * en caché local del navegador (IndexedDB), evitando consumir cuota de escritura de Firestore.
   */
  async uploadProjectPdf(
    file: File,
    onProgress?: (progress: number, statusText?: string) => void,
    extraCacheKeys: string[] = []
  ): Promise<string> {
    if (!file || file.size <= 0) {
      throw new Error('STORAGE_ERROR: El archivo PDF está vacío.');
    }
    if (file.size > MAX_CLOUD_PDF_SIZE) {
      throw new Error(
        'STORAGE_ERROR: El archivo PDF supera el límite de 50 MB. Para archivos más pesados, súbelo a Google Drive y pega el enlace externo.'
      );
    }

    const url = await this.uploadFile(file, 'proyectos', (pct, statusText) => {
      if (onProgress) onProgress(pct, statusText);
    });

    await this.cacheProjectPdf([url, ...extraCacheKeys], file, file.name);
    return url;
  },

  async downloadProjectPdf(
    pdfUrl?: string,
    projectId?: string
  ): Promise<ProjectPdfDownloadResult> {
    const cleanUrl = String(pdfUrl || '').trim();
    const expectedFilename = extractExpectedFilename(cleanUrl, projectId);

    // 1. Enlace externo (Google Drive, etc.)
    if (cleanUrl && /^https?:\/\//i.test(cleanUrl)) {
      return { status: 'external', url: cleanUrl };
    }

    // 2. Caché local rápida en IndexedDB (por URL o por ID de proyecto)
    if (cleanUrl) {
      const cachedByUrl = await getPdfFromCache(cleanUrl);
      if (cachedByUrl) {
        return {
          status: 'ok',
          blob: cachedByUrl.blob,
          filename: cachedByUrl.filename || expectedFilename,
          source: 'cache',
        };
      }
    }
    if (projectId) {
      const cachedById = await getPdfFromCache(`project:${projectId}`);
      if (cachedById) {
        return {
          status: 'ok',
          blob: cachedById.blob,
          filename: cachedById.filename || expectedFilename,
          source: 'cache',
        };
      }
    }

    if (!cleanUrl) {
      return { status: 'missing', expectedFilename, reason: 'empty_url' };
    }

    // 3. Archivo guardado previamente en Firebase Firestore (/archivos_pdf/{fileId})
    const parsedCloud = parseFirestorePdfUrl(cleanUrl);
    if (parsedCloud) {
      const metaSnap = await getDoc(doc(db, 'archivos_pdf', parsedCloud.fileId));
      if (!metaSnap.exists()) {
        return { status: 'missing', expectedFilename, reason: 'cloud_missing' };
      }

      const meta = metaSnap.data() as {
        filename?: string;
        totalChunks?: number;
      };
      const expectedChunks = Number(meta.totalChunks) || 1;
      const partsQuery = query(
        collection(db, 'archivos_pdf', parsedCloud.fileId, 'partes'),
        orderBy('index', 'asc'),
        limit(MAX_CLOUD_CHUNKS)
      );
      const partsSnap = await getDocs(partsQuery);
      if (partsSnap.empty || partsSnap.size < expectedChunks) {
        return { status: 'missing', expectedFilename, reason: 'cloud_missing' };
      }

      const byteArrays: Uint8Array[] = [];
      partsSnap.docs.forEach((d) => {
        const chunkData = d.data()?.data;
        if (typeof chunkData === 'string' && chunkData.length > 0) {
          byteArrays.push(base64ToUint8Array(chunkData));
        }
      });

      if (byteArrays.length === 0) {
        return { status: 'missing', expectedFilename, reason: 'cloud_missing' };
      }

      const blob = new Blob(byteArrays, { type: 'application/pdf' });
      const rawName = String(meta.filename || parsedCloud.filename || expectedFilename);
      const filename = rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`;
      await this.cacheProjectPdf(
        projectId ? [cleanUrl, `project:${projectId}`] : [cleanUrl],
        blob,
        filename
      );
      return { status: 'ok', blob, filename, source: 'cloud' };
    }

    // 4. Archivo físico en el servidor (/uploads/proyectos/...): SOLO descargar si el archivo físico real existe
    try {
      const response = await fetch('/api/public/project-pdf', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: projectId || '',
          pdfUrl: cleanUrl,
          onlyPhysical: true,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (response.ok && contentType.includes('application/json')) {
        const data = await response.json();
        if (data.source === 'external' && data.externalUrl) {
          return { status: 'external', url: data.externalUrl };
        }
        if (data.source === 'uploaded' && data.pdfBase64) {
          const bytes = base64ToUint8Array(data.pdfBase64);
          const blob = new Blob([bytes], { type: 'application/pdf' });
          const rawName = String(data.filename || expectedFilename);
          const filename = rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`;
          await this.cacheProjectPdf(
            projectId ? [cleanUrl, `project:${projectId}`] : [cleanUrl],
            blob,
            filename
          );
          return { status: 'ok', blob, filename, source: 'server' };
        }
      }
    } catch {
      // Si el servidor no responde o no tiene el archivo físico, se reporta como ausente
    }

    return { status: 'missing', expectedFilename, reason: 'legacy_missing' };
  },

  async deleteCloudPdf(pdfUrl?: string): Promise<void> {
    const parsedCloud = parseFirestorePdfUrl(String(pdfUrl || ''));
    if (!parsedCloud) return;
    try {
      const partsSnap = await getDocs(
        query(collection(db, 'archivos_pdf', parsedCloud.fileId, 'partes'), limit(MAX_CLOUD_CHUNKS))
      );
      await Promise.all(partsSnap.docs.map((d) => deleteDoc(d.ref).catch(() => {})));
      await deleteDoc(doc(db, 'archivos_pdf', parsedCloud.fileId)).catch(() => {});
    } catch (err) {
      console.warn('No se pudo limpiar el PDF anterior en Firebase:', err);
    }
  },

  async getCachedPdf(url: string): Promise<{ blob: Blob; filename: string } | null> {
    return getPdfFromCache(url);
  },

  async uploadFile(
    file: File,
    folder: string = '',
    onProgress?: (progress: number, statusText?: string) => void
  ): Promise<string> {
    let uploadId: string | null = null;
    try {
      if (onProgress) onProgress(5, 'Iniciando transferencia al servidor...');

      const startData = await postUploadJson({
        action: 'start',
        filename: file.name,
        folder,
      });
      uploadId = startData.uploadId;

      const totalChunks = Math.max(1, Math.ceil(file.size / SERVER_CHUNK_SIZE));
      if (onProgress) onProgress(10, `Subiendo bloque 1 de ${totalChunks}...`);

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * SERVER_CHUNK_SIZE;
        const end = Math.min(file.size, start + SERVER_CHUNK_SIZE);
        const slice = file.slice(start, end);
        const buffer = await slice.arrayBuffer();
        const chunkBase64 = arrayBufferToBase64(buffer);

        await postUploadJson({
          action: 'chunk',
          uploadId,
          chunkIndex,
          chunkBase64,
        });

        if (onProgress) {
          const pct = Math.min(95, Math.round(((chunkIndex + 1) / totalChunks) * 84) + 10);
          const nextStep =
            chunkIndex + 1 < totalChunks
              ? `Subiendo bloque ${chunkIndex + 2} de ${totalChunks}...`
              : 'Ensamblando archivo PDF completo...';
          onProgress(pct, nextStep);
        }
      }

      const finishData = await postUploadJson({
        action: 'finish',
        uploadId,
      });

      if (onProgress) onProgress(100, 'Archivo PDF guardado correctamente.');
      if (!finishData?.url) {
        throw new Error('STORAGE_ERROR: El servidor no devolvió la URL del archivo guardado.');
      }
      return finishData.url;
    } catch (err: any) {
      if (uploadId) {
        postUploadJson({ action: 'abort', uploadId }).catch(() => {});
      }
      if (err instanceof Error && err.message.startsWith('STORAGE_ERROR: ')) {
        throw err;
      }
      throw new Error(`STORAGE_ERROR: ${err?.message || 'Error de red al intentar subir el archivo'}`);
    }
  },
};
