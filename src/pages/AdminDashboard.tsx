import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { careerService, projectService, userService } from '../services/firestoreService';
import { BookOpen, GraduationCap, Users, Clock, CheckCircle2, User, MapPin, Calendar, Cloud, CloudUpload, Sparkles, Loader2, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import { Project } from '../types';
import { useAuth } from '../contexts/AuthContext';

export default function AdminDashboard() {
  const { isAdmin } = useAuth();
  const autoCleanedRef = useRef(false);
  const [stats, setStats] = useState({
    projects: 0,
    careers: 0,
    duplicateCareers: 0,
    users: 0,
  });
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [cleaningDuplicates, setCleaningDuplicates] = useState(false);
  const [cleanupFeedback, setCleanupFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    loadStats();
  }, [isAdmin]);

  const loadStats = async () => {
    setLoading(true);
    try {
      const [projects, careers, users] = await Promise.all([
        projectService.getAll(),
        careerService.getAll(),
        isAdmin ? userService.getAll().catch(() => []) : Promise.resolve([]),
      ]);

      const uniqueCareerNames = new Set(
        careers.map((c) => c.name.trim().toLowerCase()).filter(Boolean)
      );
      const uniqueCount = uniqueCareerNames.size;
      const duplicates = Math.max(0, careers.length - uniqueCount);

      if (isAdmin && duplicates > 0 && !autoCleanedRef.current) {
        autoCleanedRef.current = true;
        setCleaningDuplicates(true);
        try {
          const result = await careerService.removeDuplicates();
          setCleanupFeedback({
            type: 'success',
            message: `Se eliminaron automáticamente ${result.removedCareers} carreras repetidas en Firebase Firestore. Ahora tienes ${result.uniqueCareers} carreras únicas.`,
          });
          setStats({
            projects: projects.length,
            careers: result.uniqueCareers,
            duplicateCareers: 0,
            users: users.length,
          });
          setRecentProjects(projects.slice(0, 5));
          return;
        } catch (cleanErr) {
          console.error('Error en limpieza automática de carreras:', cleanErr);
        } finally {
          setCleaningDuplicates(false);
        }
      }

      setStats({
        projects: projects.length,
        careers: uniqueCount,
        duplicateCareers: duplicates,
        users: users.length,
      });

      setRecentProjects(projects.slice(0, 5));
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCleanDuplicateCareers = async () => {
    setCleaningDuplicates(true);
    setCleanupFeedback(null);
    try {
      const result = await careerService.removeDuplicates();
      setCleanupFeedback({
        type: 'success',
        message: `Limpieza completada: se eliminaron ${result.removedCareers} carreras duplicadas en Firebase. Quedaron ${result.uniqueCareers} carreras únicas.`,
      });
      await loadStats();
    } catch (err) {
      console.error('Error cleaning duplicate careers:', err);
      setCleanupFeedback({
        type: 'error',
        message: 'No se pudieron eliminar los duplicados. Verifica tus permisos de administrador.',
      });
    } finally {
      setCleaningDuplicates(false);
    }
  };

  const statCards = [
    { label: 'Proyectos', value: stats.projects, icon: BookOpen, color: 'text-emerald-700', bg: 'bg-green-100/80' },
    { label: 'Carreras', value: stats.careers, icon: GraduationCap, color: 'text-green-700', bg: 'bg-emerald-100/80' },
    { label: 'Usuarios', value: stats.users, icon: Users, color: 'text-teal-700', bg: 'bg-teal-100/80' },
  ];

  return (
    <div className="p-6">
      <div className="mb-8 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">Panel de Administración</h2>
          <p className="text-sm text-gray-500 font-medium">Resumen general del estado del repositorio institucional.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start xl:self-auto">
          <div className="flex items-center space-x-2 bg-emerald-50 text-emerald-700 px-4 py-2.5 rounded-2xl border border-emerald-100">
            <Cloud className="h-4 w-4" />
            <span className="text-[10px] font-black uppercase tracking-widest">Firebase Activo</span>
          </div>
        </div>
      </div>

      {cleanupFeedback && (
        <div
          className={`mb-6 p-4 rounded-2xl flex items-center justify-between gap-3 text-sm font-bold border ${
            cleanupFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="flex items-center space-x-2">
            {cleanupFeedback.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0" />
            )}
            <span>{cleanupFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setCleanupFeedback(null)}
            className="text-xs font-black uppercase tracking-wider hover:underline shrink-0"
          >
            Cerrar
          </button>
        </div>
      )}

      {!loading && isAdmin && stats.duplicateCareers > 0 && (
        <div className="mb-8 p-6 bg-amber-50 border border-amber-200 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-extrabold text-amber-900">
              Se detectaron {stats.duplicateCareers} carreras repetidas en Firebase ({stats.careers + stats.duplicateCareers} registros totales, {stats.careers} únicas)
            </h3>
            <p className="text-xs text-amber-800 font-medium mt-1">
              Puedes eliminar las copias repetidas automáticamente conservando intactas todas las referencias de proyectos y usuarios.
            </p>
          </div>
          <button
            type="button"
            disabled={cleaningDuplicates}
            onClick={handleCleanDuplicateCareers}
            className="inline-flex items-center justify-center space-x-2 px-5 py-3 bg-amber-600 text-white rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-amber-700 transition-all shrink-0 disabled:opacity-60 cursor-pointer"
          >
            {cleaningDuplicates ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>{cleaningDuplicates ? 'Limpiando...' : 'Eliminar Duplicados'}</span>
          </button>
        </div>
      )}

      {/* Prompt to migrate JSON if Firestore is still empty */}
      {!loading && isAdmin && stats.projects === 0 && (
        <div className="mb-8 p-6 bg-amber-50 border border-amber-200 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-extrabold text-amber-900">
              Tu base de datos Firebase Firestore aún está vacía
            </h3>
            <p className="text-xs text-amber-800 font-medium mt-1">
              Puedes importar en un clic todas las carreras y proyectos que estaban en los archivos JSON internos.
            </p>
          </div>
          <Link
            to="/admin/backup"
            className="inline-flex items-center space-x-2 px-5 py-3 bg-amber-600 text-white rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-amber-700 transition-all shrink-0"
          >
            <CloudUpload className="h-4 w-4" />
            <span>Migrar Datos JSON</span>
          </Link>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {statCards.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-white/95 p-6 rounded-3xl shadow-sm border border-green-100 flex items-center space-x-4 h-full"
          >
            <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color}`}>
              <stat.icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-emerald-700/70 uppercase tracking-widest leading-none mb-1">{stat.label}</p>
              <p className="text-2xl font-extrabold text-gray-900 leading-none">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white/95 rounded-3xl shadow-sm border border-green-100 overflow-hidden h-full flex flex-col">
          <div className="px-6 py-6 border-b border-green-100 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100/80 rounded-xl">
                <Clock className="h-5 w-5 text-emerald-700" />
              </div>
              <h3 className="text-lg font-extrabold text-gray-900 tracking-tight">Actividad Reciente</h3>
            </div>
            <span className="bg-green-100 text-emerald-700 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
              Últimos {recentProjects.length}
            </span>
          </div>
          <div className="flex-1">
            <div className="divide-y divide-green-50">
              {recentProjects.map((p) => (
                <div key={p.id} className="p-6 hover:bg-green-50/50 transition-all group">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="flex-shrink-0">
                      <div className="p-3 bg-white border border-green-100 rounded-2xl shadow-sm group-hover:border-green-300 group-hover:bg-green-50/60 transition-colors">
                        <BookOpen className="h-5 w-5 text-emerald-600" />
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
                        <h4 className="text-sm font-extrabold text-gray-900 group-hover:text-emerald-700 transition-colors line-clamp-1">
                          {p.title}
                        </h4>
                        <div className="flex items-center space-x-2 shrink-0">
                          <span className="bg-green-100 text-emerald-700 text-[9px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider flex items-center">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Publicado
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        <div className="flex items-center text-gray-500 space-x-1.5">
                          <User className="h-3.5 w-3.5 text-emerald-500" />
                          <span className="text-xs font-bold">
                            <span className="text-gray-400 uppercase text-[9px] font-black mr-1">Por:</span>
                            {p.uploadedByName || 'Sistema'}
                          </span>
                        </div>

                        <div className="flex items-center text-gray-500 space-x-1.5">
                          <MapPin className="h-3.5 w-3.5 text-amber-400" />
                          <span className="text-xs font-bold text-gray-600 truncate max-w-[150px]">
                            {p.provenance}
                          </span>
                        </div>

                        <div className="flex items-center text-gray-400 space-x-1.5 ml-auto">
                          <Calendar className="h-3.5 w-3.5" />
                          <span className="text-[10px] font-bold uppercase tracking-tighter">
                            {p.createdAt ? new Date(p.createdAt).toLocaleDateString('es-VE') : p.year}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {recentProjects.length === 0 && (
              <div className="p-12 text-center">
                <div className="inline-flex p-4 bg-gray-50 rounded-full mb-3">
                  <Clock className="h-8 w-8 text-gray-300" />
                </div>
                <p className="text-gray-400 text-sm font-bold uppercase tracking-widest">No hay actividad reciente</p>
              </div>
            )}
          </div>
        </div>

        {/* System Info */}
        <div className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-3xl p-8 text-white shadow-xl shadow-green-200/70 relative overflow-hidden h-full">
          <div className="relative z-10">
            <h3 className="text-xl font-extrabold mb-4 tracking-tight">Estado del Sistema</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <span className="text-sm font-medium opacity-85">Versión</span>
                <span className="font-bold">v3.0.0 (Cloud)</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <span className="text-sm font-medium opacity-85">Base de Datos</span>
                <span className="font-bold">Firebase Firestore</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <span className="text-sm font-medium opacity-85">Autenticación</span>
                <span className="font-bold">Firebase Auth (Google)</span>
              </div>
              <div className="mt-8">
                <p className="text-xs font-medium opacity-80 mb-2 uppercase tracking-widest">Persistencia en la Nube</p>
                <div className="w-full bg-white/15 h-2 rounded-full overflow-hidden">
                  <div className="bg-green-200 w-full h-full rounded-full" />
                </div>
                <p className="text-[10px] mt-2 font-bold uppercase opacity-85">
                  Sincronizado con Firestore Cloud
                </p>
              </div>
            </div>
          </div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/15 rounded-full -mr-16 -mt-16 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-green-300/25 rounded-full -ml-12 -mb-12 blur-2xl" />
        </div>
      </div>
    </div>
  );
}
