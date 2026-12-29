import express from "express";
import { createServer as createViteServer } from "vite";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import { jsPDF } from "jspdf";
import crypto from "node:crypto";
import {
  STATE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  getRedirectUri,
  isAllowedRequestOrigin,
  createOAuthState,
  consumeOAuthState,
  saveGitHubSession,
  getGitHubSession,
  deleteGitHubSession,
  renderOAuthCallbackHtml,
} from "./server/oauthHelpers.ts";
import {
  readSyncState,
  syncWorkspaceToGitHub,
} from "./server/githubSync.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = "uptm_secret_key_2024_secure_hash"; // En producción usar env var
const DATA_DIR = path.resolve(process.cwd(), "data");
const USERS_FILE = path.resolve(DATA_DIR, "users.json");

// Asegurar que el directorio de datos existe
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function getUsers() {
  try {
    // Intentar leer de /data/ primero, luego del raíz si existe (migración)
    const rootUsersFile = path.resolve(process.cwd(), "users.json");
    let targetFile = USERS_FILE;
    
    if (!fs.existsSync(USERS_FILE) && fs.existsSync(rootUsersFile)) {
      console.log("getUsers: Migrando users.json desde el raíz a /data/");
      fs.copyFileSync(rootUsersFile, USERS_FILE);
    }

    if (!fs.existsSync(USERS_FILE)) {
      console.warn(`getUsers: Archivo no encontrado en ${USERS_FILE}. Creando uno vacío.`);
      fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2));
      return [];
    }

    const data = fs.readFileSync(USERS_FILE, "utf-8");
    const users = JSON.parse(data);
    
    // Migración y limpieza
    return users.map((u: any) => ({
      ...u,
      fullName: u.fullName || u.name || "Usuario sin nombre",
      role: u.role || "viewer"
    }));
  } catch (err) {
    console.error("getUsers: Error crítico leyendo usuarios:", err);
    return [];
  }
}

function saveUsers(users: any[]) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

async function startServer() {
  const uploadsDir = path.resolve(process.cwd(), "uploads");
  console.log(`[Server] Directorio de archivos: ${uploadsDir}`);
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      // Guardamos siempre en uploadsDir temporalmente para evitar problemas de orden en multipart form data
      cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
      const timestamp = Date.now();
      const safeName = file.originalname.replace(/[^a-z0-9.]/gi, "_").toLowerCase();
      cb(null, `${timestamp}_${safeName}`);
    }
  });

  const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

  const app = express();
  const PORT = 3000;

  app.set('trust proxy', true);
  app.use(cookieParser());
  
  // Middleware para depuración de peticiones con volcado a archivo para análisis exacto
  app.use((req, res, next) => {
    if (
      !req.url.startsWith('/@vite') &&
      !req.url.startsWith('/src/') &&
      !req.url.startsWith('/api/security/') &&
      !req.url.startsWith('/api/github/') &&
      !req.url.startsWith('/auth/callback')
    ) {
      const logLine = `[${new Date().toISOString()}] INCOMING: ${req.method} ${req.url} | Headers: ${JSON.stringify(req.headers)}\n`;
      try {
        fs.appendFileSync(path.resolve(process.cwd(), "server-debug.log"), logLine);
      } catch (e) {}
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
      
      // Interceptamos res.send y res.json para saber qué responde la app
      const originalSend = res.send;
      res.send = function(body: any): any {
        const respLog = `[${new Date().toISOString()}] OUTGOING RESP TO: ${req.method} ${req.url} | STATUS: ${res.statusCode} | Body Length: ${body ? (typeof body === 'string' ? body.length : JSON.stringify(body).length) : 0} | Preview: ${body && typeof body === 'string' ? body.substring(0, 100).replace(/\n/g, ' ') : 'non-string'}\n`;
        try {
          fs.appendFileSync(path.resolve(process.cwd(), "server-debug.log"), respLog);
        } catch (e) {}
        return originalSend.apply(this, arguments as any);
      };
    }
    next();
  });

  // Ruta de subida resiliente con captura interactiva de errores de multer
  app.post("/api/upload", (req, res, next) => {
    console.log(`[Upload API] Recibiendo petición de subida para: ${req.url}`);
    
    upload.single("file")(req, res, async (err: any) => {
      if (err) {
        console.error("[Upload API] Error de multer en subida:", err);
        return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ 
          error: `Error al procesar el archivo: ${err.message || String(err)}` 
        });
      }
      
      try {
        if (!req.file) {
          console.warn("[Upload API] Fallo: No se recibió req.file");
          return res.status(400).json({ error: "No se recibió ningún archivo en el servidor" });
        }
        
        console.log(`[Upload API] Multer procesado con éxito en disco. File: ${req.file.originalname}, TempPath: ${req.file.path}, Folder option: ${req.body?.folder}`);

        const folder = (req.body && req.body.folder) || "";
        const filename = req.file.filename;
        let finalPath = req.file.path;
        
        if (folder) {
          const destDir = path.resolve(uploadsDir, folder);
          // Creamos la carpeta destino si no existe
          if (!fs.existsSync(destDir)) {
            fs.mkdirSync(destDir, { recursive: true });
          }
          const movedPath = path.resolve(destDir, filename);
          // Movemos el archivo de uploadsDir a uploadsDir/folder de forma robusta
          try {
            await fs.promises.rename(req.file.path, movedPath);
          } catch (renameErr) {
            console.log(`[Upload API] Renombrado directo falló (${renameErr}). Intentando copiar y eliminar...`);
            await fs.promises.copyFile(req.file.path, movedPath);
            await fs.promises.unlink(req.file.path);
          }
          finalPath = movedPath;
        }
        
        const fileUrl = folder ? `/uploads/${folder}/${filename}` : `/uploads/${filename}`;
        console.log(`[Upload API] ÉXITO: Archivo guardado físicamente en ${finalPath} -> URL: ${fileUrl}`);
        
        res.setHeader('Content-Type', 'application/json');
        return res.status(200).json({ url: fileUrl });
      } catch (error: any) {
        console.error("[Upload API] Error crítico guardando la subida:", error);
        
        // Limpiamos el archivo temporal si existe para evitar archivos huérfanos
        if (req.file && req.file.path && fs.existsSync(req.file.path)) {
          try {
            await fs.promises.unlink(req.file.path);
          } catch (unlinkErr) {}
        }
        
        if (!res.headersSent) {
          return res.status(500).json({ error: "Error interno en el servidor al procesar la subida del archivo" });
        }
      }
    });
  });

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // Subida por bloques en JSON (evita bloqueos del proxy con multipart/form-data o XHR)
  const activeChunkUploads = new Map<string, { tempPath: string; finalPath: string; fileUrl: string }>();

  app.post("/api/upload-chunk", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    try {
      const { action, filename, folder, uploadId, chunkBase64, chunkIndex } = req.body || {};

      if (action === "start") {
        const safeFolder = String(folder || "").replace(/[^a-zA-Z0-9_-]/g, "");
        const safeName = String(filename || "documento.pdf").replace(/[^a-z0-9.]/gi, "_").toLowerCase();
        const finalFilename = `${Date.now()}_${safeName}`;
        const destDir = safeFolder ? path.resolve(uploadsDir, safeFolder) : uploadsDir;

        if (!fs.existsSync(destDir)) {
          fs.mkdirSync(destDir, { recursive: true });
        }

        const newUploadId = `up_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        const tempPath = path.resolve(uploadsDir, `.tmp_${newUploadId}`);
        const finalPath = path.resolve(destDir, finalFilename);
        const fileUrl = safeFolder ? `/uploads/${safeFolder}/${finalFilename}` : `/uploads/${finalFilename}`;

        await fs.promises.writeFile(tempPath, Buffer.alloc(0));
        activeChunkUploads.set(newUploadId, { tempPath, finalPath, fileUrl });
        console.log(`[Upload Chunk] Iniciando subida ${newUploadId} -> ${fileUrl}`);
        return res.json({ uploadId: newUploadId, filename: finalFilename });
      }

      if (action === "chunk") {
        const meta = activeChunkUploads.get(String(uploadId || ""));
        if (!meta) {
          return res.status(404).json({ error: "Sesión de subida no encontrada o expirada" });
        }
        if (typeof chunkBase64 !== "string") {
          return res.status(400).json({ error: "Bloque de archivo inválido" });
        }
        const buffer = Buffer.from(chunkBase64, "base64");
        await fs.promises.appendFile(meta.tempPath, buffer);
        return res.json({ ok: true, chunkIndex });
      }

      if (action === "finish") {
        const key = String(uploadId || "");
        const meta = activeChunkUploads.get(key);
        if (!meta) {
          return res.status(404).json({ error: "Sesión de subida no encontrada para finalizar" });
        }
        try {
          await fs.promises.rename(meta.tempPath, meta.finalPath);
        } catch {
          await fs.promises.copyFile(meta.tempPath, meta.finalPath);
          await fs.promises.unlink(meta.tempPath);
        }
        activeChunkUploads.delete(key);
        console.log(`[Upload Chunk] ÉXITO: Archivo guardado en ${meta.finalPath} -> URL: ${meta.fileUrl}`);
        return res.json({ url: meta.fileUrl });
      }

      if (action === "abort") {
        const key = String(uploadId || "");
        const meta = activeChunkUploads.get(key);
        if (meta) {
          if (fs.existsSync(meta.tempPath)) {
            await fs.promises.unlink(meta.tempPath).catch(() => {});
          }
          activeChunkUploads.delete(key);
        }
        return res.json({ ok: true });
      }

      return res.status(400).json({ error: "Acción de subida no válida" });
    } catch (error: any) {
      console.error("[Upload Chunk] Error:", error);
      return res.status(500).json({ error: error?.message || "Error interno al subir el archivo" });
    }
  });

  // Función para generar PDF oficial al vuelo para proyectos cargados en base de datos sin archivo físico
  async function generateProjectPdf(project: any, careerNameOverride?: string): Promise<Buffer> {
    console.log(`[PDF Generator] Iniciando generación automática para: "${project.title}"`);
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const pageWidth = 210;
    const pageHeight = 297;
    const marginX = 15;
    const contentWidth = pageWidth - marginX * 2;
    let y = 18;

    // Encabezado institucional
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text("UNIVERSIDAD POLITÉCNICA TERRITORIAL DEL ESTADO MÉRIDA KLÉBER RAMÍREZ", pageWidth / 2, y, { align: "center" });
    y += 4.5;
    doc.text("REPOSITORIO DIGITAL DE TRABAJOS DE GRADO Y PROYECTOS UPTM", pageWidth / 2, y, { align: "center" });
    y += 8;

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.5);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 10;

    // Tipo de investigación
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(5, 150, 105);
    doc.text(String(project.type || "PROYECTO SOCIO TECNOLÓGICO").toUpperCase(), marginX, y);
    y += 6.5;

    // Título del proyecto
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    const titleLines = doc.splitTextToSize(String(project.title || "Sin título"), contentWidth);
    doc.text(titleLines, marginX, y);
    y += titleLines.length * 5.6 + 6;

    // Resolver nombre de carrera
    let careerName = String(careerNameOverride || "").trim();
    if (!careerName) {
      careerName = String(project.careerId || "N/A");
      try {
        const carrerasPath = path.resolve(DATA_DIR, "carreras.json");
        if (fs.existsSync(carrerasPath)) {
          const carreras = JSON.parse(fs.readFileSync(carrerasPath, "utf-8"));
          const foundC = carreras.find((x: any) => x.id === project.careerId);
          if (foundC) {
            careerName = foundC.name || foundC.description || careerName;
          }
        }
      } catch {}
    }

    const authorsText = Array.isArray(project.authors)
      ? project.authors.join(", ")
      : String(project.authors || "N/A");

    const metadataRows: Array<{ label: string; value: string; accent?: boolean }> = [
      { label: "AUTOR(ES):", value: authorsText },
      { label: "AÑO DE PRESENTACIÓN:", value: String(project.year || "N/A") },
      { label: "PROGRAMA DE FORMACIÓN:", value: careerName },
      { label: "NIVEL ACADÉMICO / GRADO:", value: String(project.academicLevel || "N/A") },
      { label: "PROCEDENCIA / SEDE:", value: String(project.provenance || "N/A") },
      { label: "SISTEMA DE SEGURIDAD ID:", value: String(project.id || "N/A").toUpperCase(), accent: true },
    ];

    doc.setFontSize(9);
    const valueX = 68;
    const valueMaxWidth = pageWidth - marginX - valueX - 4;
    const measuredRows = metadataRows.map((row) => {
      const lines = doc.splitTextToSize(row.value || "N/A", valueMaxWidth);
      return { ...row, lines, height: Math.max(6, lines.length * 4.5 + 2.5) };
    });

    const cardHeight = measuredRows.reduce((acc, r) => acc + r.height, 0) + 10;
    const cardY = y;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.rect(marginX, cardY, contentWidth, cardHeight, "FD");

    let cardTextY = cardY + 7;
    for (const row of measuredRows) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(100, 116, 139);
      doc.text(row.label, marginX + 5, cardTextY);

      doc.setFont("helvetica", row.accent ? "bold" : "normal");
      if (row.accent) {
        doc.setTextColor(5, 150, 105);
      } else {
        doc.setTextColor(30, 41, 59);
      }
      doc.text(row.lines, valueX, cardTextY);
      cardTextY += row.height;
    }

    y = cardY + cardHeight + 10;

    // Resumen / Abstract con paginación limpia
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("RESUMEN DEL PROYECTO", marginX, y);
    y += 6.5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const abstractText = String(
      project.abstract ||
        "No se ha documentado un resumen o abstract de investigación detallado para este trabajo de grado en el sistema."
    );
    const abstractLines = doc.splitTextToSize(abstractText, contentWidth);
    const lineHeight = 4.8;
    const maxBodyY = 238;

    for (const line of abstractLines) {
      if (y > maxBodyY) {
        doc.addPage();
        y = 22;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(51, 65, 85);
      }
      doc.text(line, marginX, y);
      y += lineHeight;
    }

    // Caja de Sello Institucional Oficial de Verificación
    if (y > 240) {
      doc.addPage();
    }
    const sealY = 248;
    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(153, 246, 228);
    doc.setLineWidth(0.5);
    doc.rect(marginX, sealY, contentWidth, 22, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 118, 110);
    doc.text("REPOSITORIO DIGITAL INTEGRADO UPTM - DOCUMENTO OFICIAL DEL PROYECTO", pageWidth / 2, sealY + 6, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(13, 148, 136);
    const createdDate = project.createdAt ? new Date(project.createdAt) : new Date();
    const formattedDate = isNaN(createdDate.getTime()) ? new Date().toLocaleDateString("es-VE") : createdDate.toLocaleDateString("es-VE");
    doc.text(`Documento consignado digitalmente el ${formattedDate} para custodia del patrimonio intelectual de la UPTM.`, pageWidth / 2, sealY + 11, { align: "center" });
    doc.text(`Registrado por: ${project.uploadedByName || "Administrador principal UPTM"}. Emitido el: ${new Date().toLocaleDateString("es-VE")}.`, pageWidth / 2, sealY + 15, { align: "center" });
    doc.text(`Huella del Sistema: ID-${project.id || "UPTM"}-SECURE-VERIFICATION-${project.year || new Date().getFullYear()}`, pageWidth / 2, sealY + 19, { align: "center" });

    const totalPages = doc.getNumberOfPages();
    for (let pNum = 1; pNum <= totalPages; pNum++) {
      doc.setPage(pNum);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Página ${pNum} de ${totalPages} - Universidad Politécnica Territorial del Estado Mérida Kléber Ramírez`,
        pageWidth / 2,
        pageHeight - 12,
        { align: "center" }
      );
    }

    const abBytes = doc.output("arraybuffer");
    return Buffer.from(abBytes);
  }

  // Ruta JSON segura que devuelve el PDF físico si existe en uploads/ o genera el documento oficial automáticamente como respaldo
  const handlePublicProjectPdf = async (req: express.Request, res: express.Response) => {
    res.setHeader("Cache-Control", "no-store");
    try {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const reqProject = body.project && typeof body.project === "object" ? body.project : null;
      const reqId = String(body.id || reqProject?.id || req.query.id || "").trim();
      const reqPdfUrl = String(body.pdfUrl || reqProject?.pdfUrl || req.query.pdfUrl || "").trim();
      const reqTitle = String(body.title || reqProject?.title || req.query.title || "").trim();
      const reqCareerName = String(body.careerName || "").trim();
      const onlyPhysical = body.onlyPhysical === true || req.query.onlyPhysical === "true";

      if (!reqId && !reqPdfUrl && !reqTitle && !reqProject) {
        return res.status(400).json({ error: "Debe indicar el proyecto o pdfUrl a descargar" });
      }

      const proyectosPaths = [
        path.join(DATA_DIR, "proyectos.json"),
        path.resolve(process.cwd(), "proyectos.json")
      ];
      const proyectosFile = proyectosPaths.find(p => fs.existsSync(p));
      const proyectos = proyectosFile ? JSON.parse(fs.readFileSync(proyectosFile, "utf-8")) : [];

      const normalizeText = (val: string) =>
        String(val || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/\s+/g, " ")
          .trim();

      let localProject: any = null;
      if (Array.isArray(proyectos)) {
        if (reqId) {
          localProject = proyectos.find((p: any) => String(p.id) === reqId);
        }
        if (!localProject && reqPdfUrl) {
          localProject = proyectos.find((p: any) => String(p.pdfUrl || "").trim() === reqPdfUrl);
        }
        if (!localProject && reqTitle) {
          const normTitle = normalizeText(reqTitle);
          localProject = proyectos.find((p: any) => normalizeText(p.title) === normTitle);
        }
      }

      const project = reqProject ? { ...localProject, ...reqProject } : localProject;
      const dbPdfUrl = String(reqPdfUrl || project?.pdfUrl || "").trim();

      if (!dbPdfUrl && !project) {
        return res.status(404).json({ error: "No se encontró el proyecto ni el campo pdfUrl en la base de datos." });
      }

      const getFilenameFromPdfUrl = (urlStr: string, fallbackId: string) => {
        if (urlStr) {
          const clean = decodeURIComponent(urlStr.split("?")[0]);
          const base = path.basename(clean).replace(/^\d+_/, "");
          if (base && base !== "/" && base !== ".") {
            return base.toLowerCase().endsWith(".pdf") ? base : `${base}.pdf`;
          }
        }
        return `Proyecto_${fallbackId || "completo"}.pdf`;
      };

      const targetFilename = getFilenameFromPdfUrl(dbPdfUrl, project?.id || reqId);

      // Si pdfUrl es un enlace externo (ej. Google Drive)
      if (dbPdfUrl && /^https?:\/\//i.test(dbPdfUrl)) {
        return res.json({
          id: project?.id || reqId,
          title: project?.title || "",
          pdfUrl: dbPdfUrl,
          filename: targetFilename,
          source: "external",
          externalUrl: dbPdfUrl
        });
      }

      const possibleUploadDirs = [
        path.resolve(process.cwd(), "uploads"),
        path.resolve(__dirname, "uploads"),
      ].filter((dir, idx, arr) => arr.indexOf(dir) === idx && fs.existsSync(dir));

      const resolveInsideDir = (baseDir: string, relTarget: string): string | null => {
        const normalizedRel = path.normalize(relTarget).replace(/^(\.\.(\/|\\|$))+/, "");
        const resolvedBase = path.resolve(baseDir);
        const resolvedFull = path.resolve(resolvedBase, normalizedRel);
        if (!resolvedFull.startsWith(resolvedBase + path.sep) && resolvedFull !== resolvedBase) {
          return null;
        }
        return fs.existsSync(resolvedFull) && fs.statSync(resolvedFull).isFile() ? resolvedFull : null;
      };

      let finalFilePath = "";

      // Buscar el archivo físico exactamente indicado en el campo pdfUrl
      if (dbPdfUrl) {
        const cleanUrl = decodeURIComponent(dbPdfUrl.split("?")[0]);
        const relativePath = cleanUrl.startsWith("/uploads/")
          ? cleanUrl.substring("/uploads/".length)
          : cleanUrl.replace(/^\/+/, "");
        const baseName = path.basename(relativePath);

        for (const dir of possibleUploadDirs) {
          const direct =
            resolveInsideDir(dir, relativePath) ||
            resolveInsideDir(dir, path.join("proyectos", baseName)) ||
            resolveInsideDir(dir, baseName);
          if (direct) {
            finalFilePath = direct;
            break;
          }
        }
      }

      if (finalFilePath) {
        const pdfBuffer = fs.readFileSync(finalFilePath);
        const rawFilename = path.basename(finalFilePath).replace(/^\d+_/, "");
        const filename = rawFilename.toLowerCase().endsWith(".pdf") ? rawFilename : `${rawFilename}.pdf`;
        return res.json({
          id: project?.id || reqId,
          title: project?.title || "",
          pdfUrl: dbPdfUrl,
          filename,
          source: "uploaded",
          pdfBase64: pdfBuffer.toString("base64")
        });
      }

      // Si se solicitó estrictamente el archivo físico completo, nunca sustituirlo por el resumen
      if (onlyPhysical) {
        return res.json({
          id: project?.id || reqId,
          title: project?.title || "",
          pdfUrl: dbPdfUrl,
          filename: targetFilename,
          source: "missing"
        });
      }

      // Respaldo automático solo cuando no se exige archivo físico exclusivo
      const fallbackProject = project || {
        id: reqId || "proyecto",
        title: reqTitle || targetFilename.replace(/\.pdf$/i, "").replace(/_/g, " "),
        authors: ["Autor registrado"],
        year: new Date().getFullYear(),
        careerId: "N/A",
        abstract: "Documento oficial generado desde los registros del Repositorio Digital UPTM.",
        type: "Proyecto",
        academicLevel: "TSU",
        provenance: "UPTM Kléber Ramírez",
      };

      const generatedBuffer = await generateProjectPdf(fallbackProject, reqCareerName);
      return res.json({
        id: fallbackProject.id || reqId,
        title: fallbackProject.title || "",
        pdfUrl: dbPdfUrl,
        filename: targetFilename,
        source: "generated",
        pdfBase64: generatedBuffer.toString("base64")
      });
    } catch (err: any) {
      console.error("[Project PDF] Error obteniendo PDF del proyecto:", err);
      return res.status(500).json({ error: "Error interno al obtener el PDF del proyecto" });
    }
  };

  app.get("/api/public/project-pdf", handlePublicProjectPdf);
  app.post("/api/public/project-pdf", handlePublicProjectPdf);

  // Ruta para descargar el proyecto completo tomando como referencia el campo id
  app.get("/api/projects/:id/download", async (req, res) => {
    try {
      const projectId = String(req.params.id || "").trim();
      if (!projectId) {
        return res.status(400).json({ error: "ID de proyecto requerido" });
      }

      const proyectosPaths = [
        path.join(DATA_DIR, "proyectos.json"),
        path.resolve(process.cwd(), "proyectos.json")
      ];
      const proyectosFile = proyectosPaths.find(p => fs.existsSync(p));
      if (!proyectosFile) {
        return res.status(404).json({ error: "Base de datos de proyectos no encontrada" });
      }

      const proyectos = JSON.parse(fs.readFileSync(proyectosFile, "utf-8"));
      const project = Array.isArray(proyectos)
        ? proyectos.find((p: any) => String(p.id) === projectId)
        : null;

      if (!project) {
        return res.status(404).json({ error: `Proyecto con ID "${projectId}" no encontrado` });
      }

      // Si el proyecto apunta a un enlace externo (ej. Google Drive)
      if (project.pdfUrl && /^https?:\/\//i.test(project.pdfUrl)) {
        if (req.headers["x-requested-with"] === "fetch") {
          return res.json({ externalUrl: project.pdfUrl });
        }
        return res.redirect(project.pdfUrl);
      }

      const possibleUploadDirs = [
        path.resolve(process.cwd(), "uploads"),
        path.resolve(__dirname, "uploads"),
      ].filter((dir, idx, arr) => arr.indexOf(dir) === idx && fs.existsSync(dir));

      const safeId = projectId.replace(/[^a-zA-Z0-9_-]/g, "");
      let finalFilePath = "";

      const resolveInsideDir = (baseDir: string, relTarget: string): string | null => {
        const normalizedRel = path.normalize(relTarget).replace(/^(\.\.(\/|\\|$))+/, "");
        const resolvedBase = path.resolve(baseDir);
        const resolvedFull = path.resolve(resolvedBase, normalizedRel);
        if (!resolvedFull.startsWith(resolvedBase + path.sep) && resolvedFull !== resolvedBase) {
          return null;
        }
        return fs.existsSync(resolvedFull) && fs.statSync(resolvedFull).isFile() ? resolvedFull : null;
      };

      // 1. Buscar el archivo exacto indicado en project.pdfUrl
      if (project.pdfUrl && typeof project.pdfUrl === "string") {
        const cleanUrl = decodeURIComponent(project.pdfUrl.split("?")[0]);
        if (cleanUrl.startsWith("/uploads/")) {
          const relativePath = cleanUrl.substring("/uploads/".length);
          const baseName = path.basename(relativePath);
          for (const dir of possibleUploadDirs) {
            const direct =
              resolveInsideDir(dir, relativePath) ||
              resolveInsideDir(dir, path.join("proyectos", baseName)) ||
              resolveInsideDir(dir, baseName);
            if (direct) {
              finalFilePath = direct;
              break;
            }
          }
        }
      }

      // 2. Buscar archivo nombrado directamente por el ID del proyecto (ej. <id>.pdf o <id>_*.pdf)
      if (!finalFilePath && safeId) {
        for (const dir of possibleUploadDirs) {
          const byIdDirect =
            resolveInsideDir(dir, path.join("proyectos", `${safeId}.pdf`)) ||
            resolveInsideDir(dir, `${safeId}.pdf`);
          if (byIdDirect) {
            finalFilePath = byIdDirect;
            break;
          }

          const proyectosSubDir = path.join(dir, "proyectos");
          if (fs.existsSync(proyectosSubDir)) {
            const match = fs.readdirSync(proyectosSubDir).find(f => {
              const lower = f.toLowerCase();
              return lower.endsWith(".pdf") && (lower === `${safeId.toLowerCase()}.pdf` || lower.startsWith(`${safeId.toLowerCase()}_`));
            });
            if (match) {
              const found = resolveInsideDir(dir, path.join("proyectos", match));
              if (found) {
                finalFilePath = found;
                break;
              }
            }
          }
        }
      }

      if (!finalFilePath) {
        const generatedBuffer = await generateProjectPdf(project);
        const fallbackName = project.pdfUrl
          ? path.basename(decodeURIComponent(project.pdfUrl.split("?")[0])).replace(/^\d+_/, "")
          : `Proyecto_${project.id}.pdf`;
        const downloadName = fallbackName.toLowerCase().endsWith(".pdf") ? fallbackName : `${fallbackName}.pdf`;
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${downloadName}"`);
        return res.send(generatedBuffer);
      }

      const rawFilename = path.basename(finalFilePath).replace(/^\d+_/, "");
      const downloadName = rawFilename.toLowerCase().endsWith(".pdf") ? rawFilename : `${rawFilename}.pdf`;
      console.log(`[Download By ID] ID="${project.id}" -> Enviando archivo completo: ${finalFilePath}`);

      res.setHeader("Content-Type", "application/pdf");
      return res.download(finalFilePath, downloadName, (err) => {
        if (err) {
          console.error("[Download By ID] Error durante la transferencia:", err);
        }
      });
    } catch (err: any) {
      console.error("[Download By ID] Error crítico:", err);
      return res.status(500).json({ error: "Error interno al descargar el proyecto completo" });
    }
  });

  // Ruta para descargas forzadas de archivos subidos
  app.get("/api/download", async (req, res) => {
    try {
      const fileUrl = req.query.url;
      console.log(`[Download] Entrando a /api/download con url:`, fileUrl);
      
      if (!fileUrl || typeof fileUrl !== "string") {
        return res.status(400).json({ error: "URL de archivo requerida" });
      }

      // Decodificar y quitar query parameters de la URL
      const cleanUrl = decodeURIComponent(fileUrl.split('?')[0]);
      console.log(`[Download] cleanUrl decodificada:`, cleanUrl);

      // Asegurar que comience con /uploads/ para seguridad
      if (!cleanUrl.startsWith("/uploads/")) {
        console.warn(`[Download] Bloqueado: No empieza con /uploads/`);
        return res.status(403).json({ error: "Acceso no autorizado" });
      }

      // Obtener la ruta relativa eliminando el prefijo /uploads/
      const relativePath = cleanUrl.substring("/uploads/".length);
      console.log(`[Download] relativePath extraída:`, relativePath);
      
      // Resolver de forma segura protegiendo contra ataques de Directory Traversal
      const safePath = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, '');
      const filename = path.basename(safePath);
      console.log(`[Download] safePath:`, safePath, `| filename:`, filename);

      // Determinar todos los directorios "uploads" posibles en este entorno de ejecución
      const possibleUploadDirs = [
        path.resolve(process.cwd(), "uploads"),
        "/uploads",
        "/workspace/uploads",
        "/app/uploads",
        path.resolve(__dirname, "uploads"),
        path.resolve(__dirname, "..", "uploads"),
        "./uploads"
      ];

      let finalFilePath = "";

      // 1. Intentar resolver de forma directa en cada uno de los directorios candidatos de subida
      for (const candidateDir of possibleUploadDirs) {
        const fullCandidatePath = path.resolve(candidateDir, safePath);
        console.log(`[Download] Probando ruta directa candidateDir="${candidateDir}" -> "${fullCandidatePath}"`);
        if (fs.existsSync(fullCandidatePath)) {
          finalFilePath = fullCandidatePath;
          console.log(`[Download] ¡Encontrado directo en!: ${finalFilePath}`);
          break;
        }
      }

      // 2. Si no se encontró físicamente, buscar en la lista de proyectos para generar el PDF correspondiente
      if (!finalFilePath) {
        console.warn(`[Download] Archivo físico ausente. Buscando proyecto en la base de datos para generar PDF dinámico...`);
        let matchedProject: any = null;

        try {
          const proyectosPath = path.resolve(DATA_DIR, "proyectos.json");
          if (fs.existsSync(proyectosPath)) {
            const proyectos = JSON.parse(fs.readFileSync(proyectosPath, 'utf-8'));
            
            // Buscar por coincidencia exhaustiva
            matchedProject = proyectos.find((p: any) => {
              if (!p.pdfUrl) return false;
              const dbUrlDecoded = decodeURIComponent(p.pdfUrl).toLowerCase();
              const reqUrlDecoded = cleanUrl.toLowerCase();
              const relPathDecoded = relativePath.toLowerCase();
              const dbFilename = path.basename(dbUrlDecoded);
              const reqFilename = filename.toLowerCase();

              return dbUrlDecoded.includes(relPathDecoded) || 
                     reqUrlDecoded.includes(dbUrlDecoded) || 
                     dbFilename === reqFilename;
            });
          }
        } catch (dbErr) {
          console.error("[Download] Error accediendo a proyectos.json:", dbErr);
        }

        if (matchedProject) {
          try {
            console.log(`[Download] ¡Coincidencia encontrada para proyecto: "${matchedProject.title}"! Generando PDF personalizado...`);
            const pdfBuffer = await generateProjectPdf(matchedProject);
            
            // Elegir el directorio de guardado por defecto (uploads de cwd)
            const targetPath = path.resolve(process.cwd(), "uploads", relativePath);
            const targetDir = path.dirname(targetPath);
            if (!fs.existsSync(targetDir)) {
              fs.mkdirSync(targetDir, { recursive: true });
            }
            
            fs.writeFileSync(targetPath, pdfBuffer);
            finalFilePath = targetPath;
            console.log(`[Download] PDF generado y guardado exitosamente en: ${finalFilePath}`);
          } catch (genErr) {
            console.error("[Download] Imposible generar el PDF del proyecto:", genErr);
          }
        }
      }

      // 3. Fallback: Buscar fuzzy recursivo (sólo si no es un proyecto o se resistió a generarse)
      if (!finalFilePath) {
        console.warn(`[Download] No encontrado directamente ni generado. Buscando recursivamente en carpetas de subida...`);
        const targetFilenameLower = filename.toLowerCase();

        for (const candidateDir of possibleUploadDirs) {
          if (!fs.existsSync(candidateDir)) continue;
          
          try {
            const items = fs.readdirSync(candidateDir);
            for (const item of items) {
              const fullItemPath = path.join(candidateDir, item);
              const stat = fs.statSync(fullItemPath);
              
              if (stat.isDirectory()) {
                const subItems = fs.readdirSync(fullItemPath);
                for (const subItem of subItems) {
                  if (subItem.toLowerCase() === targetFilenameLower) {
                    finalFilePath = path.join(fullItemPath, subItem);
                    break;
                  }
                }
              } else if (item.toLowerCase() === targetFilenameLower) {
                finalFilePath = fullItemPath;
                break;
              }
              if (finalFilePath) break;
            }
          } catch (dirErr) {}
          if (finalFilePath) break;
        }
      }

      // 4. Último recurso (Fallback general)
      if (!finalFilePath) {
        console.warn(`[Download] Sigue sin encontrarse, buscando cualquier PDF disponible...`);
        for (const candidateDir of possibleUploadDirs) {
          const proyectosDirCandidate = path.join(candidateDir, "proyectos");
          if (fs.existsSync(proyectosDirCandidate)) {
            try {
              const files = fs.readdirSync(proyectosDirCandidate).filter(f => f.toLowerCase().endsWith('.pdf'));
              if (files.length > 0) {
                finalFilePath = path.resolve(proyectosDirCandidate, files[0]);
                break;
              }
            } catch (err) {}
          }
        }
      }

      // Validar finalmente si encontramos un archivo que existe físicamente
      if (!finalFilePath || !fs.existsSync(finalFilePath)) {
        console.warn(`[Download] Fallaron todas las opciones de descarga.`);
        return res.status(404).json({ error: "Archivo de proyecto no disponible física ni virtualmente." });
      }

      const cleanFilename = path.basename(finalFilePath).replace(/^\d+_/, "");
      console.log(`[Download] Transfiriendo de forma exitosa de disco: ${finalFilePath} -> ${cleanFilename}`);
      
      // Forzar cabeceras de content-type y content-disposition de forma segura
      res.setHeader('Content-Type', 'application/pdf');
      return res.download(finalFilePath, cleanFilename, (err) => {
        if (err) {
          console.error("[Download] Error durante la transferencia de stream del archivo:", err);
        }
      });
    } catch (err: any) {
      console.error("[Download] Error crítico de servidor en /api/download:", err);
      return res.status(500).json({ error: "Error interno al procesar la descarga" });
    }
  });
  
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString(), env: process.env.NODE_ENV });
  });

  // Ensure initial admin exists
  let users = getUsers();
  const douglasEmail = "galvisdouglas@gmail.com";
  const hasDouglas = users.some(u => u.email === douglasEmail);
  
  const douglasData = {
    id: "1",
    fullName: "Douglas Galvis",
    email: douglasEmail,
    password: "$2b$10$ke0FcuLs7TTX/3U28NwWJODzCYciJlFrn0snT20haXD4FPppaVqNi",
    role: "admin",
    provenance: "Ejido: Municipio Campo Elías (Sede Central)",
    careerId: "pnf-informatica",
    createdAt: "2026-05-13T19:51:21.643Z"
  };

  if (!hasDouglas) {
    console.log("Iniciando: Creando administrador Douglas Galvis...");
    users.push(douglasData);
    saveUsers(users);
  } else {
    // Asegurar que tenga ID "1" y rol "admin"
    let changed = false;
    users = users.map(u => {
      if (u.email === douglasEmail) {
        if (u.id !== "1" || u.role !== "admin" || u.fullName !== "Douglas Galvis" || u.password !== douglasData.password) {
          changed = true;
          return { ...u, ...douglasData };
        }
      }
      return u;
    });
    if (changed) {
      console.log("Iniciando: Sincronizando datos de administrador Douglas Galvis...");
      saveUsers(users);
    }
  }


  // Public Data Routes (READ ONLY)
  app.get("/api/public/:table", (req, res) => {
    const { table } = req.params;
    const allowedPublicTables = ["proyectos", "carreras"];
    
    if (!allowedPublicTables.includes(table)) {
      return res.status(403).json({ error: "Acceso prohibido a esta tabla" });
    }

    const possiblePaths = [
      path.join(DATA_DIR, `${table}.json`),
      path.resolve(process.cwd(), `${table}.json`)
    ];

    const filePath = possiblePaths.find(p => fs.existsSync(p));
    if (!filePath) {
      // Return empty array for projects/careers if they don't exist yet
      if (table === "proyectos" || table === "carreras") return res.json([]);
      return res.status(404).json({ error: "No encontrado" });
    }

    try {
      const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      res.json(content);
    } catch (err) {
      res.status(500).json({ error: "Error al leer datos" });
    }
  });

  // Auth Routes
  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const users = getUsers();
    const user = users.find((u: any) => u.email === email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
      console.warn(`Login fallido: ${email}`);
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    // Asegurar que Douglas Galvis siempre sea admin en el token
    const userRole = (user.email === "galvisdouglas@gmail.com") ? "admin" : user.role;

    const token = jwt.sign(
      { id: user.id, email: user.email, role: userRole, fullName: user.fullName },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: true, 
      sameSite: "none", 
      maxAge: 24 * 60 * 60 * 1000 
    });

    const { password: _, ...userWithoutPassword } = { ...user, role: userRole };
    console.log(`Login exitoso: ${email} (Rol: ${userRole})`);
    res.json(userWithoutPassword);
  });

  app.post("/api/auth/logout", (req, res) => {
    res.clearCookie("auth_token");
    console.log("Logout exitoso");
    res.json({ success: true });
  });

  app.get("/api/auth/me", (req, res) => {
    const token = req.cookies.auth_token;
    if (!token) return res.status(401).json({ error: "No autenticado" });

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      const users = getUsers();
      const user = users.find((u: any) => u.id === decoded.id || u.email === decoded.email);
      
      if (!user) return res.status(401).json({ error: "Usuario no encontrado" });
      
      const role = (user.email === "galvisdouglas@gmail.com") ? "admin" : user.role;
      const { password: _, ...userWithoutPassword } = { ...user, role };
      res.json(userWithoutPassword);
    } catch (err) {
      res.status(401).json({ error: "Token inválido" });
    }
  });

  app.post("/api/auth/change-password", async (req, res) => {
    const { email, oldPassword, newPassword } = req.body;
    let users = getUsers();
    const userIndex = users.findIndex((u: any) => u.email === email);

    if (userIndex === -1) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    if (!bcrypt.compareSync(oldPassword, users[userIndex].password)) {
      return res.status(401).json({ error: "La contraseña anterior es incorrecta" });
    }

    users[userIndex].password = bcrypt.hashSync(newPassword, 10);
    saveUsers(users);
    res.json({ success: true });
  });

  // Función para enviar correo de recuperación de contraseña con clave temporal
  async function sendRecoveryEmail(email: string, fullName: string, tempPassword: string) {
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpFrom = process.env.SMTP_FROM || "Repositorio Digital UPTM <no-reply@uptm.edu.ve>";

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            background-color: #f8fafc;
            color: #1e293b;
            margin: 0;
            padding: 0;
            -webkit-font-smoothing: antialiased;
          }
          .container {
            max-width: 600px;
            margin: 40px auto;
            background: #ffffff;
            border-radius: 24px;
            padding: 40px;
            box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
            border: 1px solid #e2e8f0;
          }
          .header {
            text-align: center;
            margin-bottom: 32px;
            border-bottom: 2px solid #f1f5f9;
            padding-bottom: 20px;
          }
          .logo {
            font-size: 22px;
            font-weight: 800;
            color: #2563eb;
            letter-spacing: -0.025em;
          }
          .title {
            font-size: 18px;
            font-weight: 700;
            color: #0f172a;
            margin-top: 8px;
          }
          .greeting {
            font-size: 15px;
            line-height: 24px;
            color: #334155;
            margin-bottom: 24px;
          }
          .alert-box {
            background-color: #eff6ff;
            border: 1px solid #bfdbfe;
            border-radius: 16px;
            padding: 24px;
            text-align: center;
            margin-bottom: 24px;
          }
          .alert-label {
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: #1d4ed8;
            margin-bottom: 8px;
            display: block;
          }
          .temp-password {
            font-family: 'Courier New', Courier, monospace;
            font-size: 32px;
            font-weight: 900;
            color: #1e40af;
            letter-spacing: 4px;
            margin: 12px 0;
            display: inline-block;
          }
          .instructions {
            font-size: 13px;
            line-height: 20px;
            color: #475569;
            margin-bottom: 32px;
          }
          .footer {
            text-align: center;
            font-size: 11px;
            color: #94a3b8;
            border-top: 1px solid #f1f5f9;
            padding-top: 24px;
            margin-top: 32px;
            line-height: 16px;
          }
          .btn {
            display: inline-block;
            background-color: #2563eb;
            color: #ffffff !important;
            font-weight: 700;
            font-size: 14px;
            text-decoration: none;
            padding: 12px 32px;
            border-radius: 12px;
            margin-top: 8px;
            box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">Repositorio Digital UPTM</div>
            <div class="title">Recuperación de Clave de Seguridad</div>
          </div>
          <div class="greeting">
            Hola, <strong>${fullName}</strong>.<br><br>
            Se ha solicitado una recuperación de contraseña para tu cuenta vinculada a este correo electrónico. Por razones de seguridad del sistema y control de accesos, se ha generado la siguiente clave temporal para tu acceso inmediato:
          </div>
          <div class="alert-box">
            <span class="alert-label">Tu Clave Temporal Generada</span>
            <span class="temp-password">${tempPassword}</span>
          </div>
          <div class="instructions">
            Por favor, copia esta clave, inicia sesión con ella y recuerda cambiarla de inmediato por una contraseña personalizada desde tu panel de configuración de perfil.<br><br>
            Si no has solicitado este restablecimiento de contraseña, por favor notifica de inmediato a los administradores de la plataforma UPTM para asegurar el acceso.
          </div>
          <div style="text-align: center; margin-bottom: 20px;">
            <a href="${process.env.APP_URL || 'http://localhost:3000'}" class="btn">Ir al Inicio de Sesión</a>
          </div>
          <div class="footer">
            Este mensaje fue enviado de forma automática por los sistemas de seguridad del Repositorio Digital UPTM.<br>
            &copy; ${new Date().getFullYear()} Universidad Politécnica Territorial del Estado Mérida Kléber Ramírez.
          </div>
        </div>
      </body>
      </html>
    `;

    const emailText = `
      Repositorio Digital UPTM - Recuperación de Clave

      Hola, ${fullName}.

      Se ha procesado una solicitud de recuperación de clave para tu cuenta. Por motivos de seguridad del sistema, se ha generado la siguiente clave temporal de acceso:

      CLAVE TEMPORAL: ${tempPassword}

      Por favor, copia esta clave, inicia sesión en el sistema y cámbiala lo antes posible desde el panel de tu usuario.

      Si no has solicitado este cambio, por favor comunícate de inmediato con el administrador del sistema.

      Enlace de Acceso: ${process.env.APP_URL || 'http://localhost:3000'}

      Atentamente,
      El Equipo de Seguridad del Repositorio Digital UPTM.
    `;

    // Registrar localmente para auditoría y desarrollo rápido
    try {
      const sentEmailsFile = path.resolve(DATA_DIR, "sent_emails.json");
      let sentEmails: any[] = [];
      if (fs.existsSync(sentEmailsFile)) {
        try {
          sentEmails = JSON.parse(fs.readFileSync(sentEmailsFile, 'utf-8'));
        } catch (err) {
          sentEmails = [];
        }
      }
      sentEmails.push({
        id: "mail-" + Math.random().toString(36).substring(2, 11),
        to: email,
        recipientName: fullName,
        subject: "Recuperación de Clave - Repositorio Digital UPTM",
        tempPassword,
        sentAt: new Date().toISOString(),
        body: emailText
      });
      fs.writeFileSync(sentEmailsFile, JSON.stringify(sentEmails, null, 2));
    } catch (err) {
      console.error("Error writing to local sent_emails.json file:", err);
    }

    if (smtpHost && smtpUser && smtpPass) {
      try {
        console.log(`[SMTP] Intentando enviar correo real de recuperación a ${email} mediante ${smtpHost}...`);
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: parseInt(smtpPort || "587"),
          secure: smtpPort === "465",
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        });

        await transporter.sendMail({
          from: smtpFrom,
          to: email,
          subject: "Recuperación de Clave - Repositorio Digital UPTM",
          text: emailText,
          html: emailHtml,
        });

        console.log(`[SMTP] Correo enviado exitosamente a ${email}`);
        return { success: true, method: "smtp" };
      } catch (smtpErr) {
        console.error("[SMTP] Fallo de envío por SMTP:", smtpErr);
        return { success: false, method: "smtp", error: smtpErr instanceof Error ? smtpErr.message : String(smtpErr) };
      }
    } else {
      console.log(`[SMTP] Correo registrado localmente en /data/sent_emails.json (Servidor SMTP no configurado en local/dev).`);
      return { success: true, method: "mock" };
    }
  }

  app.post("/api/auth/recover-password", async (req, res) => {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "El correo electrónico es requerido." });
    }

    const users = getUsers();
    const userIndex = users.findIndex((u: any) => u.email.toLowerCase() === email.toLowerCase());

    if (userIndex === -1) {
      return res.status(404).json({ error: "El correo electrónico no está registrado en el sistema." });
    }

    const user = users[userIndex];
    // Generar una clave temporal segura y legible
    const tempPassword = "UPTM" + Math.floor(1000 + Math.random() * 9000);
    
    // Almacenar encriptada
    users[userIndex].password = bcrypt.hashSync(tempPassword, 10);
    saveUsers(users);

    console.log(`[Recovery] Contraseña de ${email} restablecida a: ${tempPassword}`);

    // Intentar envío de correo
    const mailResult = await sendRecoveryEmail(user.email, user.fullName, tempPassword);

    // Registrar el evento en auditoria.json
    try {
      const AUDITORIA_FILE = path.resolve(DATA_DIR, "auditoria.json");
      let auditLog: any[] = [];
      if (fs.existsSync(AUDITORIA_FILE)) {
        try {
          auditLog = JSON.parse(fs.readFileSync(AUDITORIA_FILE, 'utf-8'));
        } catch (e) {
          auditLog = [];
        }
      }
      auditLog.push({
        id: Math.random().toString(36).substring(2, 11),
        userId: user.id || "externo",
        fullName: user.fullName || "Usuario no autenticado",
        email: user.email,
        role: user.role || "viewer",
        provenance: user.provenance || "N/A",
        careerId: user.careerId || "N/A",
        action: "RECUPERACION_CLAVE_TEMPORAL",
        details: `Se generó una nueva clave temporal para ${user.email} y se le envió por correo electrónico por seguridad del sistema (${mailResult.method}).`,
        createdAt: new Date().toISOString()
      });
      fs.writeFileSync(AUDITORIA_FILE, JSON.stringify(auditLog, null, 2));
    } catch (auditErr) {
      console.error("Error registrando auditoria de recuperación de clave:", auditErr);
    }

    res.json({
      success: true,
      fullName: user.fullName,
      email: user.email,
      tempPassword: tempPassword,
      mailMethod: mailResult.method,
      mailSent: mailResult.success
    });
  });

  // User Management (Admin Only)
  const isAdmin = (req: any, res: any, next: any) => {
    const token = req.cookies.auth_token;
      if (!token) {
        console.warn(`[isAdmin] Sin token desde ${req.ip} a ${req.url}`);
        return res.status(401).json({ error: "No autorizado: Inicie sesión nuevamente" });
      }
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        console.log(`[isAdmin] Token verificado para: ${decoded.email}`);
        
        const users = getUsers();
        const user = users.find((u: any) => 
          (u.id && decoded.id && String(u.id) === String(decoded.id)) || 
          (u.email && decoded.email && u.email.toLowerCase() === decoded.email.toLowerCase())
        );
        
        if (!user) {
          if (decoded.email && decoded.email.toLowerCase() === "galvisdouglas@gmail.com") {
            console.log(`[isAdmin] Douglas Galvis (Admin Root) verificado por email.`);
            req.user = { id: "1", email: "galvisdouglas@gmail.com", role: "admin", fullName: "Douglas Galvis" };
            return next();
          }
          console.warn(`[isAdmin] Usuario ${decoded.email} no existe en DB`);
          return res.status(401).json({ error: "Usuario no existe o fue eliminado" });
        }
  
        const isAdminUser = user.role === "admin" || user.email.toLowerCase() === "galvisdouglas@gmail.com";
        if (isAdminUser) {
          req.user = { ...user };
          delete (req.user as any).password;
          return next();
        } else {
          console.warn(`[isAdmin] Acceso Denegado: ${user.email} es ${user.role}`);
          return res.status(403).json({ error: "Se requieren privilegios de administrador" });
        }
      } catch (err) {
        console.error("[isAdmin] Token inválido:", err);
        return res.status(401).json({ error: "Sesión expirada" });
      }
  };

  app.get("/api/users", isAdmin, (req, res) => {
    const users = getUsers().map(({ password, ...u }: any) => {
      return {
        ...u,
        fullName: u.fullName || u.name || "Usuario sin nombre",
        provenance: u.provenance || "N/A",
        careerId: u.careerId || "N/A"
      };
    });
    console.log(`[API] Enviando ${users.length} usuarios a ${(req as any).user.email}`);
    res.json(users);
  });

  // Database Explorer (Admin Only)
  app.get("/api/admin/database", isAdmin, (req, res) => {
    try {
      const foldersToScan = [DATA_DIR, path.resolve(process.cwd())];
      let tables: any[] = [];
      const seenFiles = new Set();

      for (const dir of foldersToScan) {
        if (!fs.existsSync(dir)) continue;
        
        const files = fs.readdirSync(dir).filter(f => f.endsWith('.json') && !f.includes('package') && !f.includes('tsconfig'));
        
        for (const file of files) {
          if (seenFiles.has(file)) continue;
          seenFiles.add(file);

          const filePath = path.join(dir, file);
          try {
            const stats = fs.statSync(filePath);
            if (stats.isDirectory()) continue;

            const contentStr = fs.readFileSync(filePath, 'utf-8');
            if (!contentStr.trim()) continue;
            
            const content = JSON.parse(contentStr);
            tables.push({
              name: file.replace('.json', ''),
              fileName: file,
              rowCount: Array.isArray(content) ? content.length : 1,
              size: stats.size,
              lastModified: stats.mtime,
              path: filePath
            });
          } catch (e) {
            console.error(`Error procesando archivo ${file} en ${dir}:`, e);
          }
        }
      }
      res.json(tables);
    } catch (err) {
      console.error("Error en /api/admin/database:", err);
      res.status(500).json({ error: "Error al leer la base de datos local: " + (err instanceof Error ? err.message : String(err)) });
    }
  });

   // Database routes helper
  async function readTable(table: string) {
    const possiblePaths = [
      path.join(DATA_DIR, `${table}.json`),
      path.resolve(process.cwd(), `${table}.json`)
    ];
    const filePath = possiblePaths.find(p => fs.existsSync(p));
    if (!filePath) return [];
    try {
      const data = await fs.promises.readFile(filePath, "utf-8");
      return JSON.parse(data);
    } catch (err) {
      console.error(`Error leyendo tabla ${table}:`, err);
      return [];
    }
  }

  async function writeTable(table: string, content: any[]) {
    const dataDirPath = path.join(DATA_DIR, `${table}.json`);
    const rootPath = path.resolve(process.cwd(), `${table}.json`);
    const filePath = fs.existsSync(rootPath) ? rootPath : dataDirPath;
    
    try {
      await fs.promises.writeFile(filePath, JSON.stringify(content, null, 2));
      return true;
    } catch (err) {
      console.error(`Error escribiendo tabla ${table}:`, err);
      throw err;
    }
  }

  app.get("/api/admin/database/:table", isAdmin, async (req, res) => {
    const { table } = req.params;
    try {
      const content = await readTable(table);
      if (table === 'users') {
        const safeContent = Array.isArray(content) 
          ? content.map(({ password, ...u }: any) => u)
          : [];
        return res.json(safeContent);
      }
      res.json(content);
    } catch (err) {
      console.error(`Error en GET /api/admin/database/${table}:`, err);
      res.status(500).json({ error: "Error al leer el contenido de la tabla" });
    }
  });

  app.post("/api/admin/database/:table", isAdmin, async (req, res) => {
    const { table } = req.params;
    console.log(`Petición para registrar en tabla: ${table}`);
    
    try {
      let content = await readTable(table);
      if (!Array.isArray(content)) content = [];
 
      const id = Math.random().toString(36).substring(2, 11);
      const newRecord = {
        id,
        ...req.body,
        createdAt: new Date().toISOString()
      };
 
      content.push(newRecord);
      await writeTable(table, content);
      console.log(`Registro exitoso en ${table} con ID: ${id}`);
      res.json(newRecord);
    } catch (err: any) {
      console.error(`Error en POST /api/admin/database/${table}:`, err);
      res.status(500).json({ error: "Error al guardar registro: " + err.message });
    }
  });

  app.put("/api/admin/database/:table/:id", isAdmin, (req, res) => {
    const { table, id } = req.params;
    const possiblePaths = [
      path.join(DATA_DIR, `${table}.json`),
      path.resolve(process.cwd(), `${table}.json`)
    ];
    let filePath = possiblePaths.find(p => fs.existsSync(p));
    
    if (!filePath) return res.status(404).json({ error: "Tabla no encontrada" });

    try {
      const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (!Array.isArray(content)) return res.status(400).json({ error: "La tabla no es un array" });

      const index = content.findIndex((item: any) => item.id === id);
      if (index === -1) return res.status(404).json({ error: "Registro no encontrado" });

      content[index] = { ...content[index], ...req.body, id }; // Ensure ID doesn't change
      fs.writeFileSync(filePath, JSON.stringify(content, null, 2));
      res.json(content[index]);
    } catch (err) {
      res.status(500).json({ error: "Error al actualizar el registro" });
    }
  });

  app.delete("/api/admin/database/:table/:id", isAdmin, (req, res) => {
    const { table, id } = req.params;
    const possiblePaths = [
      path.join(DATA_DIR, `${table}.json`),
      path.resolve(process.cwd(), `${table}.json`)
    ];
    let filePath = possiblePaths.find(p => fs.existsSync(p));
    
    if (!filePath) return res.status(404).json({ error: "Tabla no encontrada" });

    try {
      let content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (!Array.isArray(content)) return res.status(400).json({ error: "La tabla no es un array" });

      if (table === 'users' && id === '1') {
        return res.status(400).json({ error: "No se puede eliminar el administrador principal" });
      }

      content = content.filter((item: any) => item.id !== id);
      fs.writeFileSync(filePath, JSON.stringify(content, null, 2));
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Error al eliminar el registro" });
    }
  });

  app.post("/api/users", isAdmin, (req, res) => {
    const { fullName, email, password, role, provenance, careerId } = req.body;
    
    if (!fullName || !email || !password || !role) {
      return res.status(400).json({ error: "Nombre, email, contraseña y rol son obligatorios" });
    }

    const users = getUsers();
    
    if (users.find((u: any) => u.email === email)) {
      return res.status(400).json({ error: "El correo ya está registrado con otro usuario" });
    }

    try {
      const newUser = {
        id: Math.random().toString(36).substring(2, 11),
        fullName,
        email,
        password: bcrypt.hashSync(password, 10),
        role,
        provenance,
        careerId,
        createdAt: new Date().toISOString()
      };

      users.push(newUser);
      saveUsers(users);
      console.log(`Usuario creado exitosamente: ${email} (ID: ${newUser.id})`);
      
      const { password: _, ...userWithoutPassword } = newUser;
      res.json(userWithoutPassword);
    } catch (error: any) {
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Error interno al crear el usuario" });
    }
  });

  app.put("/api/users/:id", isAdmin, (req, res) => {
    const { id } = req.params;
    const { fullName, email, password, role, provenance, careerId } = req.body;
    const users = getUsers();
    const index = users.findIndex((u: any) => u.id === id);

    if (index === -1) return res.status(404).json({ error: "Usuario no encontrado" });

    users[index] = {
      ...users[index],
      fullName: fullName || users[index].fullName,
      email: email || users[index].email,
      role: role || users[index].role,
      provenance: provenance !== undefined ? provenance : users[index].provenance,
      careerId: careerId !== undefined ? careerId : users[index].careerId
    };

    if (password) {
      users[index].password = bcrypt.hashSync(password, 10);
    }

    saveUsers(users);
    const { password: _, ...userWithoutPassword } = users[index];
    res.json(userWithoutPassword);
  });

  app.delete("/api/users/:id", isAdmin, (req, res) => {
    const { id } = req.params;
    let users = getUsers();
    
    if (id === "1") {
      return res.status(400).json({ error: "No se puede eliminar el administrador principal" });
    }

    users = users.filter((u: any) => u.id !== id);
    saveUsers(users);
    res.json({ success: true });
  });

  // Endpoint de solo lectura para migrar los datos de los archivos JSON internos (/data) hacia Firebase Firestore
  app.get("/api/migration/local-json", (req, res) => {
    const readLocalTable = (tableName: string) => {
      try {
        const filePath = path.resolve(DATA_DIR, `${tableName}.json`);
        if (!fs.existsSync(filePath)) return [];
        const raw = JSON.parse(fs.readFileSync(filePath, "utf-8"));
        return Array.isArray(raw) ? raw : [raw];
      } catch (err) {
        console.error(`[Migration] Error leyendo ${tableName}.json:`, err);
        return [];
      }
    };

    res.setHeader("Cache-Control", "no-store");
    return res.json({
      carreras: readLocalTable("carreras"),
      proyectos: readLocalTable("proyectos"),
      auditoria: readLocalTable("auditoria"),
    });
  });

  // Cifrado seguro en servidor (bcrypt) para claves asignadas a perfiles de usuario en Firestore
  app.post("/api/security/hash-password", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    try {
      const rawPassword = typeof req.body?.password === "string" ? req.body.password : "";
      if (rawPassword.length < 6 || rawPassword.length > 128) {
        return res.status(400).json({
          error: "La clave debe tener entre 6 y 128 caracteres.",
        });
      }
      const passwordHash = await bcrypt.hash(rawPassword, 10);
      return res.json({ passwordHash });
    } catch (error) {
      console.error("[Security] Error generando hash de clave:", error);
      return res.status(500).json({ error: "No se pudo cifrar la clave en el servidor." });
    }
  });

  // =========================================================================
  // Integración Real GitHub OAuth 2.0 + Sincronización Automática de Cambios
  // =========================================================================
  app.get("/api/github/status", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const configured = Boolean(
      process.env["GITHUB_CLIENT_ID"] && process.env["GITHUB_CLIENT_SECRET"],
    );
    const session = getGitHubSession(req.cookies?.[SESSION_COOKIE_NAME]);
    const syncState = readSyncState();
    return res.json({
      configured,
      connected: Boolean(session),
      username: session?.login || "galvisdouglas",
      avatarUrl: session?.avatarUrl || null,
      repoName: syncState.repoName,
      lastSync: syncState.lastSync,
    });
  });

  app.get("/api/github/auth/url", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const clientId = process.env["GITHUB_CLIENT_ID"];
    const clientSecret = process.env["GITHUB_CLIENT_SECRET"];
    if (!clientId || !clientSecret) {
      return res.status(503).json({
        error:
          "Faltan GITHUB_CLIENT_ID y GITHUB_CLIENT_SECRET en la configuración del servidor.",
      });
    }

    const { state, nonce } = createOAuthState();
    res.cookie(STATE_COOKIE_NAME, nonce, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/auth/callback",
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: getRedirectUri("/auth/callback"),
      scope: "repo read:user",
      state,
      login: "galvisdouglas",
    });

    return res.json({
      url: `https://github.com/login/oauth/authorize?${params.toString()}`,
    });
  });

  app.get(["/auth/callback", "/auth/callback/"], async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.clearCookie(STATE_COOKIE_NAME, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/auth/callback",
    });

    try {
      const oauthError =
        typeof req.query.error === "string" ? req.query.error : "";
      if (oauthError) {
        const desc =
          typeof req.query.error_description === "string"
            ? req.query.error_description
            : oauthError;
        return res.status(400).type("html").send(renderOAuthCallbackHtml(false, desc));
      }

      const code = typeof req.query.code === "string" ? req.query.code : "";
      const state = typeof req.query.state === "string" ? req.query.state : "";
      const cookieNonce =
        typeof req.cookies?.[STATE_COOKIE_NAME] === "string"
          ? req.cookies[STATE_COOKIE_NAME]
          : undefined;

      if (!code || !consumeOAuthState(state, cookieNonce)) {
        return res
          .status(400)
          .type("html")
          .send(
            renderOAuthCallbackHtml(
              false,
              "La sesión de autorización expiró o no es válida. Intenta conectar nuevamente.",
            ),
          );
      }

      const clientId = process.env["GITHUB_CLIENT_ID"];
      const clientSecret = process.env["GITHUB_CLIENT_SECRET"];
      if (!clientId || !clientSecret) {
        return res
          .status(500)
          .type("html")
          .send(
            renderOAuthCallbackHtml(
              false,
              "Credenciales OAuth de GitHub no configuradas en el servidor.",
            ),
          );
      }

      const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: getRedirectUri("/auth/callback"),
        }),
      });

      const tokenJson = (await tokenRes.json().catch(() => ({}))) as {
        access_token?: string;
        error_description?: string;
        error?: string;
      };

      if (!tokenRes.ok || !tokenJson.access_token) {
        return res
          .status(400)
          .type("html")
          .send(
            renderOAuthCallbackHtml(
              false,
              tokenJson.error_description ||
                tokenJson.error ||
                "No se pudo intercambiar el código de autorización con GitHub.",
            ),
          );
      }

      const userRes = await fetch("https://api.github.com/user", {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${tokenJson.access_token}`,
          "User-Agent": "Repositorio-Digital-UPTMKR",
        },
      });

      const userJson = (await userRes.json().catch(() => ({}))) as {
        login?: string;
        avatar_url?: string;
      };

      if (!userRes.ok || !userJson.login) {
        return res
          .status(400)
          .type("html")
          .send(
            renderOAuthCallbackHtml(
              false,
              "No se pudo verificar el usuario autenticado en GitHub.",
            ),
          );
      }

      const sessionId = crypto.randomBytes(32).toString("hex");
      saveGitHubSession(sessionId, {
        accessToken: tokenJson.access_token,
        login: userJson.login,
        avatarUrl: userJson.avatar_url || null,
      });

      res.cookie(SESSION_COOKIE_NAME, sessionId, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      return res.status(200).type("html").send(renderOAuthCallbackHtml(true));
    } catch (error) {
      console.error("[GitHub OAuth] Error en callback:", error);
      return res
        .status(500)
        .type("html")
        .send(
          renderOAuthCallbackHtml(
            false,
            "Ocurrió un error procesando la respuesta de GitHub.",
          ),
        );
    }
  });

  app.post("/api/github/logout", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      return res.status(403).json({ error: "Origen de solicitud no permitido." });
    }
    deleteGitHubSession(req.cookies?.[SESSION_COOKIE_NAME]);
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
    });
    return res.json({ ok: true });
  });

  app.post("/api/github/sync", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      return res.status(403).json({ error: "Origen de solicitud no permitido." });
    }

    const session = getGitHubSession(req.cookies?.[SESSION_COOKIE_NAME]);
    if (!session) {
      return res.status(401).json({
        error: "Debes conectar tu cuenta de GitHub (galvisdouglas) antes de sincronizar.",
      });
    }

    try {
      const currentState = readSyncState();
      const requestedRepo =
        typeof req.body?.repoName === "string" && req.body.repoName.trim()
          ? req.body.repoName.trim()
          : currentState.repoName;
      const commitMessage =
        typeof req.body?.commitMessage === "string"
          ? req.body.commitMessage.trim()
          : undefined;
      const catalogSnapshot =
        req.body?.catalogSnapshot &&
        typeof req.body.catalogSnapshot === "object" &&
        !Array.isArray(req.body.catalogSnapshot)
          ? (req.body.catalogSnapshot as Record<string, unknown>)
          : null;

      const record = await syncWorkspaceToGitHub({
        token: session.accessToken,
        owner: session.login,
        repoName: requestedRepo,
        commitMessage,
        catalogSnapshot,
      });

      return res.json({ ok: true, lastSync: record });
    } catch (error) {
      console.error("[GitHub Sync] Error sincronizando repositorio:", error);
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo completar la sincronización con GitHub.";
      return res.status(400).json({ error: message });
    }
  });

  app.use("/uploads", express.static(uploadsDir));

  // Global Error Handler for API routes
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error(`[Global Error Handler] Error de petición en ${req.method} ${req.url}:`, err);
    if (!res.headersSent) {
      res.status(err.status || 500).json({
        error: err.message || "Error interno del servidor",
        details: typeof err === 'object' ? err : String(err)
      });
    } else {
      next(err);
    }
  });

  // Vite middleware
  if (process.env.NODE_ENV !== "production") {
    try {
      console.log("Iniciando Vite middleware...");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
      console.log("Vite middleware listo");
    } catch (viteErr) {
      console.error("Error al iniciar Vite:", viteErr);
    }
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
