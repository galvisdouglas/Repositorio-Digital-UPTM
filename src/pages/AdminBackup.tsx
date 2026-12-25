import React, { useState, useEffect } from 'react';
import {
  Database,
  Download,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  CloudUpload,
  Cloud,
  RefreshCw,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  careerService,
  projectService,
  userService,
  logService,
  migrationService,
  LocalJsonSnapshot,
} from '../services/firestoreService';
import { useAuth } from '../contexts/AuthContext';

export default function AdminBackup() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [loadingCounts, setLoadingCounts] = useState(true);
  const [localPreview, setLocalPreview] = useState<LocalJsonSnapshot | null>(null);
  const [cloudCounts, setCloudCounts] = useState({
    careers: 0,
    projects: 0,
    users: 0,
    logs: 0,
  });
  const [pendingRestoreFile, setPendingRestoreFile] = useState<File | null>(null);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({
    type: null,
    message: '',
  });

  const loadCounts = async () => {
    setLoadingCounts(true);
    try {
      const [localData, careers, projects, users, logs] = await Promise.all([
        migrationService.fetchLocalJson().catch(() => null),
        careerService.getAll().catch(() => []),
        projectService.getAll().catch(() => []),
        isAdmin ? userService.getAll().catch(() => []) : Promise.resolve([]),
        isAdmin ? logService.getAll().catch(() => []) : Promise.resolve([]),
      ]);
      setLocalPreview(localData);
      setCloudCounts({
        careers: careers.length,
        projects: projects.length,
        users: users.length,
        logs: logs.length,
      });
    } finally {
      setLoadingCounts(false);
    }
  };

  useEffect(() => {
    loadCounts();
  }, [isAdmin]);

  const handleMigrateLocalJson = async () => {
    setMigrating(true);
    setStatus({ type: null, message: '' });
    try {
      const localData = localPreview || (await migrationService.fetchLocalJson());
      const report = await migrationService.importDatasetToFirestore(localData);
      await loadCounts();
      setStatus({
        type: 'success',
        message: `Migración completada en Firebase Firestore: ${report.careersImported} carreras, ${report.projectsImported} proyectos y ${report.logsImported} logs importados (${report.careersSkipped + report.projectsSkipped} ya existían).`,
      });
    } catch (error: unknown) {
      console.error(error);
      let msg = 'Error al migrar los datos internos a Firebase Firestore.';
      if (error instanceof Error) {
        try {
          const parsed = JSON.parse(error.message);
          msg = parsed.error || msg;
        } catch {
          msg = error.message || msg;
        }
      }
      setStatus({ type: 'error', message: msg });
    } finally {
      setMigrating(false);
    }
  };

  const handleExport = async () => {
    setLoading(true);
    setStatus({ type: null, message: '' });
    try {
      const backupData = await migrationService.exportFullBackup();

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `UPTM_Respaldo_Completo_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setStatus({
        type: 'success',
        message: `Respaldo completo de Firebase generado (${backupData.counts.proyectos} proyectos, ${backupData.counts.carreras} carreras, ${backupData.counts.users} usuarios y ${backupData.counts.auditoria} logs).`,
      });
    } catch (error) {
      console.error(error);
      setStatus({ type: 'error', message: 'Error al exportar los datos desde Firebase.' });
    }
    setLoading(false);
  };

  const handleSelectRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingRestoreFile(file);
    setStatus({ type: null, message: '' });
    e.target.value = '';
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestoreFile) return;
    setLoading(true);
    setStatus({ type: null, message: '' });

    try {
      const text = await pendingRestoreFile.text();
      const backupData = JSON.parse(text);
      const report = await migrationService.importDatasetToFirestore(backupData);
      await loadCounts();
      setPendingRestoreFile(null);
      setStatus({
        type: 'success',
        message: `Restauración completada en Firebase: ${report.careersImported} carreras, ${report.projectsImported} proyectos, ${report.usersImported} usuarios y ${report.logsImported} registros de auditoría importados.`,
      });
    } catch (error: unknown) {
      console.error(error);
      setStatus({
        type: 'error',
        message:
          error instanceof Error
            ? `Error al restaurar el respaldo: ${error.message}`
            : 'Error al importar el archivo JSON en Firebase.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            Respaldo y Migración a Firebase
          </h2>
          <p className="text-sm text-gray-500 font-medium">
            Migra la información de los archivos JSON internos a Firebase Firestore y gestiona tus copias de seguridad.
          </p>
        </div>
        <button
          onClick={loadCounts}
          disabled={loadingCounts}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-xs font-bold text-gray-600 hover:bg-gray-50 transition-all self-start"
        >
          <RefreshCw className={`h-4 w-4 ${loadingCounts ? 'animate-spin' : ''}`} />
          <span>Actualizar conteos</span>
        </button>
      </div>

      {/* Firebase Connected Banner + One-Click Migration */}
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50/50 p-6 sm:p-8 rounded-3xl border border-emerald-200/80 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start space-x-4">
            <div className="p-3.5 bg-emerald-600 text-white rounded-2xl shadow-lg shadow-emerald-200 shrink-0">
              <Cloud className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2 mb-1">
                <h3 className="text-lg font-extrabold text-emerald-950">
                  Firebase Firestore Conectado
                </h3>
                <span className="px-2.5 py-0.5 bg-emerald-600 text-white rounded-full text-[10px] font-black uppercase tracking-wider">
                  Activo
                </span>
              </div>
              <p className="text-xs text-emerald-800 font-medium leading-relaxed max-w-2xl">
                Todos los registros nuevos se guardan permanentemente en la nube de Firebase Firestore.
                Usa el botón para transferir los datos iniciales de los archivos JSON internos (<code className="bg-white/70 px-1.5 py-0.5 rounded">/data/*.json</code>) hacia Firestore sin duplicar registros existentes.
              </p>

              <div className="mt-4 flex flex-wrap gap-3 text-xs font-bold">
                <div className="bg-white/90 px-3 py-1.5 rounded-xl border border-emerald-100 text-emerald-900">
                  En Firebase: {cloudCounts.projects} proyectos · {cloudCounts.careers} carreras · {cloudCounts.logs} logs
                </div>
                {localPreview && (
                  <div className="bg-white/70 px-3 py-1.5 rounded-xl border border-emerald-100 text-emerald-700">
                    En JSON interno: {localPreview.proyectos.length} proyectos · {localPreview.carreras.length} carreras · {localPreview.auditoria.length} logs
                  </div>
                )}
              </div>
            </div>
          </div>

          {isAdmin && (
            <button
              onClick={handleMigrateLocalJson}
              disabled={migrating || loading}
              className="flex items-center justify-center space-x-2 bg-emerald-600 text-white px-6 py-4 rounded-2xl font-extrabold text-sm hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50 shrink-0 cursor-pointer"
            >
              {migrating ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Migrando a Firebase...</span>
                </>
              ) : (
                <>
                  <CloudUpload className="h-5 w-5" />
                  <span>Migrar JSON Interno a Firebase</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {status.type && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-2xl flex items-center space-x-3 ${
            status.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {status.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : (
            <AlertTriangle className="h-5 w-5 shrink-0" />
          )}
          <span className="text-sm font-bold">{status.message}</span>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <motion.div
          whileHover={{ y: -4 }}
          className="bg-white p-10 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center"
        >
          <div className="p-5 bg-blue-50 rounded-full mb-6">
            <Download className="h-8 w-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-extrabold text-gray-900 mb-2">Exportar Respaldo JSON</h3>
          <p className="text-sm text-gray-500 font-medium mb-8 max-w-xs">
            Descarga una copia completa en formato JSON de tus colecciones almacenadas en Firebase Firestore.
          </p>
          <button
            disabled={loading || migrating}
            onClick={handleExport}
            className="w-full flex items-center justify-center space-x-2 bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
            <span>Descargar Respaldo JSON</span>
          </button>
        </motion.div>

        <motion.div
          whileHover={{ y: -4 }}
          className="bg-white p-10 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center"
        >
          <div className="p-5 bg-orange-50 rounded-full mb-6 text-orange-600">
            <Upload className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-extrabold text-gray-900 mb-2">Restaurar en Firebase</h3>
          <p className="text-sm text-gray-500 font-medium mb-8 max-w-xs">
            Importa un archivo de respaldo <code className="bg-gray-100 px-1 rounded">.json</code> para cargar carreras, proyectos, usuarios, autoridades y auditoría en Firestore.
          </p>

          {pendingRestoreFile ? (
            <div className="w-full space-y-3">
              <div className="p-3 bg-orange-50 border border-orange-100 rounded-xl text-xs font-bold text-orange-900 truncate">
                Archivo listo: {pendingRestoreFile.name}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPendingRestoreFile(null)}
                  disabled={loading}
                  className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold text-xs uppercase hover:bg-gray-200 transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRestore}
                  disabled={loading}
                  className="flex-1 py-3 bg-orange-600 text-white rounded-xl font-bold text-xs uppercase hover:bg-orange-700 transition-all flex items-center justify-center space-x-1.5"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
                  <span>Confirmar Importación</span>
                </button>
              </div>
            </div>
          ) : (
            <label className="w-full flex items-center justify-center space-x-2 bg-white text-orange-600 border-2 border-orange-100 px-8 py-4 rounded-2xl font-bold hover:bg-orange-50 transition-all cursor-pointer">
              <Upload className="h-5 w-5" />
              <span>Seleccionar Archivo JSON</span>
              <input
                disabled={loading || migrating || !isAdmin}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleSelectRestoreFile}
              />
            </label>
          )}
        </motion.div>
      </div>
    </div>
  );
}
