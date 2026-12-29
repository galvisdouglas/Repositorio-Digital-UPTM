import React, { useState, useEffect } from 'react';
import {
  Database,
  Table,
  Cloud,
  RefreshCw,
  ChevronRight,
  FileJson,
  Hash,
  Trash2,
  Edit2,
  X,
  Save,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Download,
  Upload,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  projectService,
  careerService,
  userService,
  logService,
  authorityService,
  pdfFileService,
  migrationService,
  PdfFileRecord,
} from '../services/firestoreService';

type CollectionKey =
  | 'proyectos'
  | 'carreras'
  | 'users'
  | 'auditoria'
  | 'autoridades'
  | 'archivos_pdf'
  | 'archivos_pdf_partes';

interface CollectionSummary {
  key: CollectionKey;
  pathLabel: string;
  label: string;
  count: number;
  rows: Record<string, unknown>[];
}

export default function AdminDatabase() {
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<CollectionKey | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [editingAuthority, setEditingAuthority] = useState<{
    id: string;
    gradoAcademico: string;
    cedula: string;
    nombres: string;
    cargo: string;
  } | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [pdfFilesCache, setPdfFilesCache] = useState<PdfFileRecord[]>([]);
  const [loadingChunks, setLoadingChunks] = useState(false);
  const [chunksLoaded, setChunksLoaded] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<{
    filename: string;
    data: Record<string, unknown>;
    summary: string;
  } | null>(null);

  const handleFullDatabaseBackup = async () => {
    if (backingUp) return;
    setBackingUp(true);
    setError(null);
    setStatusMessage(null);
    try {
      const backup = await migrationService.exportFullBackup();
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
      const filename = `UPTM_Respaldo_Completo_${stamp}.json`;

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setStatusMessage(
        `Respaldo externo descargado (${filename}): ${backup.counts.proyectos} proyectos, ${backup.counts.carreras} carreras, ${backup.counts.users} usuarios, ${backup.counts.autoridades} autoridades y ${backup.counts.auditoria} registros de auditoría.`
      );
    } catch (err) {
      console.error('Error generando respaldo completo:', err);
      setError('No se pudo generar el respaldo completo de Firebase. Verifica tu conexión y permisos.');
    } finally {
      setBackingUp(false);
    }
  };

  const handleSelectRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setStatusMessage(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('El archivo no contiene un JSON de respaldo válido.');
      }
      const carrerasCount = Array.isArray(parsed.carreras)
        ? parsed.carreras.length
        : Array.isArray(parsed.careers)
        ? parsed.careers.length
        : 0;
      const proyectosCount = Array.isArray(parsed.proyectos)
        ? parsed.proyectos.length
        : Array.isArray(parsed.projects)
        ? parsed.projects.length
        : 0;
      const usersCount = Array.isArray(parsed.users) ? parsed.users.length : 0;
      const logsCount = Array.isArray(parsed.auditoria) ? parsed.auditoria.length : 0;
      const authoritiesCount = Array.isArray(parsed.autoridades) ? parsed.autoridades.length : 0;

      if (carrerasCount === 0 && proyectosCount === 0 && usersCount === 0 && logsCount === 0 && authoritiesCount === 0) {
        setError('El archivo seleccionado no contiene registros reconocibles para restaurar.');
        return;
      }

      setPendingRestore({
        filename: file.name,
        data: parsed,
        summary: `${proyectosCount} proyectos, ${carrerasCount} carreras, ${usersCount} usuarios, ${authoritiesCount} autoridades y ${logsCount} registros de auditoría`,
      });
    } catch (err) {
      console.error('Error leyendo archivo de respaldo:', err);
      setError('No se pudo leer el archivo JSON. Asegúrate de seleccionar un respaldo generado por el sistema.');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore || restoring) return;
    setRestoring(true);
    setError(null);
    setStatusMessage(null);
    try {
      const report = await migrationService.importDatasetToFirestore(
        pendingRestore.data as Parameters<typeof migrationService.importDatasetToFirestore>[0]
      );
      setPendingRestore(null);
      setStatusMessage(
        `Restauración completada en Firebase: ${report.projectsImported} proyectos, ${report.careersImported} carreras, ${report.usersImported} usuarios, ${report.authoritiesImported} autoridades y ${report.logsImported} logs restaurados (${report.projectsSkipped + report.careersSkipped + report.usersSkipped + report.authoritiesSkipped} ya existían).`
      );
      await loadCollections();
    } catch (err) {
      console.error('Error restaurando base de datos:', err);
      setError(
        err instanceof Error && !err.message.startsWith('{')
          ? `Error al restaurar: ${err.message}`
          : 'No se pudo completar la restauración en Firebase. Verifica tus permisos de administrador.'
      );
    } finally {
      setRestoring(false);
    }
  };

  const loadCollections = async () => {
    setLoading(true);
    setError(null);
    setChunksLoaded(false);
    try {
      const [proyectos, carreras, users, auditoria, autoridades, archivosPdf] = await Promise.all([
        projectService.getAll(),
        careerService.getAll(),
        userService.getAll(),
        logService.getAll(),
        authorityService.getAll(),
        pdfFileService.getAll(),
      ]);

      setPdfFilesCache(archivosPdf);
      const totalPdfChunks = archivosPdf.reduce((acc, f) => acc + (Number(f.totalChunks) || 0), 0);

      setCollections([
        { key: 'proyectos', pathLabel: '/proyectos', label: 'Proyectos', count: proyectos.length, rows: proyectos as unknown as Record<string, unknown>[] },
        { key: 'carreras', pathLabel: '/carreras', label: 'Carreras / PNF', count: carreras.length, rows: carreras as unknown as Record<string, unknown>[] },
        { key: 'users', pathLabel: '/users', label: 'Usuarios', count: users.length, rows: users as unknown as Record<string, unknown>[] },
        { key: 'auditoria', pathLabel: '/auditoria', label: 'Auditoría', count: auditoria.length, rows: auditoria as unknown as Record<string, unknown>[] },
        { key: 'autoridades', pathLabel: '/autoridades', label: 'Autoridades', count: autoridades.length, rows: autoridades as unknown as Record<string, unknown>[] },
        { key: 'archivos_pdf', pathLabel: '/archivos_pdf', label: 'Archivos PDF', count: archivosPdf.length, rows: archivosPdf as unknown as Record<string, unknown>[] },
        { key: 'archivos_pdf_partes', pathLabel: '/archivos_pdf/{fileId}/partes', label: 'Bloques PDF (Subcolección)', count: totalPdfChunks, rows: [] },
      ]);
    } catch (err: unknown) {
      console.error('Error loading Firestore collections:', err);
      setError('No se pudieron consultar las colecciones en Firebase Firestore.');
    } finally {
      setLoading(false);
    }
  };

  const loadPdfChunksLazily = async () => {
    if (chunksLoaded || loadingChunks) return;
    if (pdfFilesCache.length === 0) {
      setChunksLoaded(true);
      return;
    }
    setLoadingChunks(true);
    setError(null);
    try {
      const chunks = await pdfFileService.getChunksForFiles(pdfFilesCache);
      setCollections((prev) =>
        prev.map((col) =>
          col.key === 'archivos_pdf_partes'
            ? { ...col, count: chunks.length, rows: chunks as unknown as Record<string, unknown>[] }
            : col
        )
      );
      setChunksLoaded(true);
    } catch (err: unknown) {
      console.error('Error loading PDF chunks:', err);
      setError('No se pudieron consultar los bloques de /archivos_pdf/{fileId}/partes.');
    } finally {
      setLoadingChunks(false);
    }
  };

  useEffect(() => {
    loadCollections();
  }, []);

  useEffect(() => {
    if (selectedKey === 'archivos_pdf_partes' && !chunksLoaded && !loading) {
      loadPdfChunksLazily();
    }
  }, [selectedKey, chunksLoaded, loading]);

  const selectedCollection = collections.find((c) => c.key === selectedKey) || null;

  const handleDeleteRecord = async (key: CollectionKey, id: string) => {
    setError(null);
    setStatusMessage(null);
    try {
      if (key === 'proyectos') await projectService.delete(id);
      else if (key === 'carreras') await careerService.delete(id);
      else if (key === 'users') await userService.delete(id);
      else if (key === 'autoridades') await authorityService.delete(id);
      else if (key === 'archivos_pdf') await pdfFileService.delete(id);
      else return;

      setConfirmDeleteId(null);
      setStatusMessage(`Registro ${id} eliminado correctamente de ${key}.`);
      await loadCollections();
    } catch (err: unknown) {
      console.error('Error deleting document:', err);
      setError('No se pudo eliminar el registro seleccionado.');
    }
  };

  const handleOpenEditAuthority = (row: Record<string, unknown>) => {
    setEditError(null);
    setConfirmDeleteId(null);
    setEditingAuthority({
      id: String(row.id || ''),
      gradoAcademico: String(row.gradoAcademico || ''),
      cedula: String(row.cedula || ''),
      nombres: String(row.nombres || ''),
      cargo: String(row.cargo || ''),
    });
  };

  const handleSaveEditAuthority = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAuthority) return;
    setEditError(null);
    setStatusMessage(null);

    const gradoAcademico = editingAuthority.gradoAcademico.trim();
    const cedula = editingAuthority.cedula.trim();
    const nombres = editingAuthority.nombres.trim();
    const cargo = editingAuthority.cargo.trim();

    if (!gradoAcademico || !cedula || !nombres || !cargo) {
      setEditError('Todos los campos son obligatorios.');
      return;
    }

    if (cedula.length < 3 || cedula.length > 30) {
      setEditError('La cédula debe tener entre 3 y 30 caracteres.');
      return;
    }

    const authRows = collections.find((c) => c.key === 'autoridades')?.rows || [];
    const duplicate = authRows.find(
      (r) =>
        String(r.id || '') !== editingAuthority.id &&
        String(r.cedula || '').trim().toLowerCase() === cedula.toLowerCase()
    );
    if (duplicate) {
      setEditError(`Ya existe otra autoridad registrada con la cédula "${cedula}".`);
      return;
    }

    setSavingEdit(true);
    try {
      await authorityService.update(editingAuthority.id, {
        gradoAcademico,
        cedula,
        nombres,
        cargo,
      });
      setEditingAuthority(null);
      setStatusMessage(`Autoridad "${gradoAcademico} ${nombres}" actualizada correctamente en /autoridades.`);
      await loadCollections();
    } catch (err: unknown) {
      console.error('Error updating authority:', err);
      setEditError('No se pudo actualizar el registro en Firebase Firestore.');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-indigo-100 rounded-xl">
              <Database className="h-6 w-6 text-indigo-600" />
            </div>
            <h2 className="text-3xl font-black text-gray-900 tracking-tight">Base de Datos Firebase</h2>
          </div>
          <p className="text-gray-500 font-medium">
            Inspecciona en tiempo real las colecciones almacenadas en Firebase Firestore.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={backingUp || restoring}
            onClick={handleFullDatabaseBackup}
            title="Descargar respaldo completo de todas las colecciones en un archivo JSON restaurable"
            className="flex items-center space-x-2 px-5 py-3 bg-blue-600 text-white rounded-2xl text-sm font-bold hover:bg-blue-700 transition-all shadow-sm disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {backingUp ? <Loader2 className="h-4 w-4 animate-spin shrink-0" /> : <Download className="h-4 w-4 shrink-0" />}
            <span>{backingUp ? 'Generando...' : 'Respaldar BD'}</span>
          </button>

          <label
            title="Cargar un archivo JSON de respaldo para restaurar la base de datos en Firebase"
            className={`flex items-center space-x-2 px-5 py-3 bg-amber-50 text-amber-800 border-2 border-amber-200 rounded-2xl text-sm font-bold hover:bg-amber-100 transition-all shadow-sm cursor-pointer whitespace-nowrap ${
              backingUp || restoring ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            {restoring ? <Loader2 className="h-4 w-4 animate-spin shrink-0" /> : <Upload className="h-4 w-4 shrink-0" />}
            <span>{restoring ? 'Restaurando...' : 'Restaurar BD'}</span>
            <input
              type="file"
              accept=".json"
              className="hidden"
              disabled={backingUp || restoring}
              onChange={handleSelectRestoreFile}
            />
          </label>

          <button
            onClick={loadCollections}
            className="flex items-center space-x-2 px-6 py-3 bg-white border-2 border-gray-100 text-gray-600 rounded-2xl font-bold hover:bg-gray-50 transition-all shadow-sm cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refrescar</span>
          </button>
        </div>
      </div>

      {pendingRestore && (
        <div className="p-6 bg-orange-50 border border-orange-200 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 bg-orange-100 text-orange-700 rounded-xl shrink-0">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-orange-950">
                Archivo listo para restaurar: {pendingRestore.filename}
              </h3>
              <p className="text-xs text-orange-800 font-medium mt-1">
                Contenido detectado: <strong>{pendingRestore.summary}</strong>. Los registros existentes se conservarán y se importarán todos los registros faltantes en Firebase Firestore.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={restoring}
              onClick={() => setPendingRestore(null)}
              className="px-4 py-2.5 bg-white text-gray-600 border border-gray-200 rounded-xl text-xs font-extrabold uppercase tracking-wider hover:bg-gray-50 transition-all cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={restoring}
              onClick={handleConfirmRestore}
              className="inline-flex items-center space-x-2 px-5 py-2.5 bg-orange-600 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider hover:bg-orange-700 transition-all shadow-md shadow-orange-200 disabled:opacity-60 cursor-pointer"
            >
              {restoring ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              <span>{restoring ? 'Restaurando...' : 'Confirmar Restauración'}</span>
            </button>
          </div>
        </div>
      )}

      {statusMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center space-x-2 text-sm font-bold">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl flex items-center space-x-2 text-sm font-bold">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Collections List */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-[2rem] p-6 shadow-xl shadow-gray-100/50 border border-gray-100">
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-6 flex items-center">
              <Table className="h-3 w-3 mr-2" />
              Colecciones Firestore
            </h3>

            <div className="mb-4 p-3 bg-emerald-50 rounded-xl text-[10px] text-emerald-700 font-bold border border-emerald-100 flex items-center">
              <Cloud className="h-3.5 w-3.5 mr-2 shrink-0" />
              <span>Persistencia Cloud Firestore</span>
            </div>

            <div className="space-y-2">
              {loading
                ? Array(7)
                    .fill(0)
                    .map((_, i) => <div key={i} className="h-16 bg-gray-50 rounded-2xl animate-pulse" />)
                : collections.map((col) => (
                    <button
                      key={col.key}
                      onClick={() => {
                        setSelectedKey(col.key);
                        setConfirmDeleteId(null);
                      }}
                      className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all group ${
                        selectedKey === col.key
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                          : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-center space-x-3 text-left min-w-0">
                        <div className={`p-2 rounded-xl shrink-0 ${selectedKey === col.key ? 'bg-indigo-500' : 'bg-white shadow-sm'}`}>
                          <FileJson className={`h-4 w-4 ${selectedKey === col.key ? 'text-white' : 'text-indigo-600'}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm truncate">{col.label}</p>
                          <p
                            className={`text-[10px] font-bold tracking-tight truncate ${
                              selectedKey === col.key ? 'text-indigo-100' : 'text-gray-400'
                            }`}
                          >
                            {col.pathLabel} · {col.count} docs
                          </p>
                        </div>
                      </div>
                      <ChevronRight
                        className={`h-4 w-4 transition-transform ${
                          selectedKey === col.key ? 'translate-x-1' : 'text-gray-300 group-hover:translate-x-1'
                        }`}
                      />
                    </button>
                  ))}
            </div>
          </div>

          <div className="bg-indigo-900 rounded-[2rem] p-6 text-white overflow-hidden relative">
            <div className="relative z-10">
              <div className="flex items-center space-x-2 mb-4">
                <Cloud className="h-4 w-4 text-emerald-400" />
                <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-300">Almacenamiento Seguro</h4>
              </div>
              <p className="text-xl font-bold mb-1">Firebase Firestore</p>
              <p className="text-xs text-indigo-300 font-medium leading-relaxed">
                Cada colección está protegida por reglas de seguridad y persiste de forma permanente en la nube.
              </p>
            </div>
            <Database className="absolute -right-4 -bottom-4 h-24 w-24 text-white/5 rotate-12" />
          </div>
        </div>

        {/* Collection Records Viewer */}
        <div className="lg:col-span-2">
          <AnimatePresence mode="wait">
            {!selectedCollection ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-[2rem] flex flex-col items-center justify-center p-12 text-center h-full min-h-[400px]"
              >
                <div className="p-4 bg-white rounded-full shadow-sm mb-4">
                  <Database className="h-8 w-8 text-gray-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-600">Selecciona una colección</h3>
                <p className="text-sm text-gray-400 max-w-xs mt-2">
                  Haz clic en una colección de Firebase Firestore a la izquierda para inspeccionar sus campos y documentos.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key={selectedCollection.key}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="bg-white rounded-[2rem] shadow-xl shadow-gray-100/50 border border-gray-100 overflow-hidden flex flex-col"
              >
                <div className="px-8 py-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-black text-gray-900 tracking-tight">
                      Colección: {selectedCollection.pathLabel}
                    </h3>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">
                      Documentos sincronizados en Firebase Firestore
                    </p>
                  </div>
                  <div className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-lg text-[10px] font-black uppercase tracking-tight flex items-center">
                    <Hash className="h-3 w-3 mr-1" />
                    {selectedCollection.count} docs
                  </div>
                </div>

                <div className="p-8">
                  {selectedCollection.key === 'archivos_pdf_partes' && loadingChunks ? (
                    <div className="text-center py-20 bg-gray-50 rounded-[2rem] border-2 border-dashed border-gray-100 flex flex-col items-center justify-center space-y-3">
                      <Loader2 className="h-7 w-7 text-indigo-500 animate-spin" />
                      <p className="text-gray-500 font-bold uppercase text-[10px] tracking-widest">
                        Cargando bloques de /archivos_pdf/&#123;fileId&#125;/partes...
                      </p>
                    </div>
                  ) : selectedCollection.rows.length > 0 ? (
                    <div className="overflow-x-auto custom-scrollbar">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-gray-100">
                            {Object.keys(selectedCollection.rows[0]).map((key) => (
                              <th
                                key={key}
                                className="px-4 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.15em]"
                              >
                                {key}
                              </th>
                            ))}
                            {(selectedCollection.key === 'proyectos' ||
                              selectedCollection.key === 'carreras' ||
                              selectedCollection.key === 'users' ||
                              selectedCollection.key === 'autoridades' ||
                              selectedCollection.key === 'archivos_pdf') && (
                              <th className="px-4 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.15em] text-right">
                                Acciones
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {selectedCollection.rows.map((row, idx) => {
                            const rowId = String(row.id || idx);
                            const rowKey = selectedCollection.key === 'archivos_pdf_partes'
                              ? `${String(row.fileId || '')}_${rowId}`
                              : rowId;
                            const canDelete =
                              selectedCollection.key === 'proyectos' ||
                              selectedCollection.key === 'carreras' ||
                              selectedCollection.key === 'users' ||
                              selectedCollection.key === 'autoridades' ||
                              selectedCollection.key === 'archivos_pdf';
                            return (
                              <tr key={rowKey} className="hover:bg-indigo-50/30 transition-colors">
                                {Object.keys(selectedCollection.rows[0]).map((colKey) => {
                                  const val = row[colKey];
                                  return (
                                    <td key={colKey} className="px-4 py-4">
                                      {typeof val === 'object' && val !== null ? (
                                        <span className="text-[10px] font-mono bg-gray-100 px-2 py-1 rounded-md text-gray-500 block truncate max-w-[140px]">
                                          {JSON.stringify(val)}
                                        </span>
                                      ) : (
                                        <span className="text-sm text-gray-700 font-medium truncate block max-w-[160px]">
                                          {val !== undefined && val !== null ? String(val) : ''}
                                        </span>
                                      )}
                                    </td>
                                  );
                                })}
                                {canDelete && (
                                  <td className="px-4 py-4 text-right whitespace-nowrap">
                                    {confirmDeleteId === rowId ? (
                                      <div className="inline-flex items-center space-x-1">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteRecord(selectedCollection.key, rowId)}
                                          className="px-2.5 py-1 bg-red-600 text-white text-[10px] font-bold rounded-lg hover:bg-red-700 cursor-pointer"
                                        >
                                          Confirmar
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteId(null)}
                                          className="px-2 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-lg hover:bg-gray-200 cursor-pointer"
                                        >
                                          No
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center space-x-1">
                                        {selectedCollection.key === 'autoridades' && (
                                          <button
                                            type="button"
                                            onClick={() => handleOpenEditAuthority(row)}
                                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                            title="Editar autoridad"
                                          >
                                            <Edit2 className="h-4 w-4" />
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteId(rowId)}
                                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                          title="Eliminar documento"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-20 bg-gray-50 rounded-[2rem] border-2 border-dashed border-gray-100">
                      <div className="p-3 bg-white w-fit mx-auto rounded-xl shadow-sm mb-3">
                        <FileJson className="h-6 w-6 text-gray-300" />
                      </div>
                      <p className="text-gray-400 font-bold uppercase text-[10px] tracking-widest">
                        No hay documentos en esta colección
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Edit Authority Modal */}
      <AnimatePresence>
        {editingAuthority && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-5 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-extrabold text-gray-900 tracking-tight">Editar Autoridad</h3>
                  <p className="text-[11px] font-bold text-gray-400">
                    Colección: /autoridades/{editingAuthority.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingAuthority(null)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-200/70 rounded-full transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEditAuthority} className="p-6 space-y-4">
                {editError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-bold flex items-center space-x-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{editError}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">
                    Grado Académico
                  </label>
                  <input
                    required
                    maxLength={100}
                    type="text"
                    value={editingAuthority.gradoAcademico}
                    onChange={(e) =>
                      setEditingAuthority((prev) =>
                        prev ? { ...prev, gradoAcademico: e.target.value } : null
                      )
                    }
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-gray-800 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">
                    Cédula
                  </label>
                  <input
                    required
                    minLength={3}
                    maxLength={30}
                    type="text"
                    value={editingAuthority.cedula}
                    onChange={(e) =>
                      setEditingAuthority((prev) =>
                        prev ? { ...prev, cedula: e.target.value } : null
                      )
                    }
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-gray-800 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">
                    Nombres
                  </label>
                  <input
                    required
                    maxLength={200}
                    type="text"
                    value={editingAuthority.nombres}
                    onChange={(e) =>
                      setEditingAuthority((prev) =>
                        prev ? { ...prev, nombres: e.target.value } : null
                      )
                    }
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-gray-800 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">
                    Cargo
                  </label>
                  <input
                    required
                    maxLength={150}
                    type="text"
                    value={editingAuthority.cargo}
                    onChange={(e) =>
                      setEditingAuthority((prev) =>
                        prev ? { ...prev, cargo: e.target.value } : null
                      )
                    }
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-gray-800 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="pt-3 flex gap-3">
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={() => setEditingAuthority(null)}
                    className="flex-1 px-5 py-3 bg-white text-gray-600 border-2 border-gray-100 rounded-2xl font-bold text-sm hover:bg-gray-50 transition-all cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="flex-1 inline-flex items-center justify-center space-x-2 px-5 py-3 bg-blue-600 text-white rounded-2xl font-bold text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50 cursor-pointer"
                  >
                    {savingEdit ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    <span>{savingEdit ? 'Guardando...' : 'Guardar Cambios'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
