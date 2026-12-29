import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { careerService, projectService, userService } from '../services/firestoreService';
import {
  BookOpen,
  GraduationCap,
  Users,
  Clock,
  CheckCircle2,
  User,
  MapPin,
  Calendar,
  Cloud,
  CloudUpload,
  Sparkles,
  Loader2,
  AlertTriangle,
  Search,
  Tag,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Project, Career, Provenance } from '../types';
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
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [filters, setFilters] = useState({
    search: '',
    careerId: '',
    year: '',
    provenance: '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [loading, setLoading] = useState(true);
  const [cleaningDuplicates, setCleaningDuplicates] = useState(false);
  const [cleanupFeedback, setCleanupFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    loadStats();
  }, [isAdmin]);

  const loadStats = async () => {
    setLoading(true);
    try {
      const [projects, fetchedCareers, users] = await Promise.all([
        projectService.getAll(),
        careerService.getAll(),
        isAdmin ? userService.getAll().catch(() => []) : Promise.resolve([]),
      ]);

      setAllProjects(projects);
      setCareers(fetchedCareers);

      const uniqueCareerNames = new Set(
        fetchedCareers.map((c) => c.name.trim().toLowerCase()).filter(Boolean)
      );
      const uniqueCount = uniqueCareerNames.size;
      const duplicates = Math.max(0, fetchedCareers.length - uniqueCount);

      if (isAdmin && duplicates > 0 && !autoCleanedRef.current) {
        autoCleanedRef.current = true;
        setCleaningDuplicates(true);
        try {
          const result = await careerService.removeDuplicates();
          const cleanedCareers = await careerService.getAll().catch(() => fetchedCareers);
          setCareers(cleanedCareers);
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

  const hasActiveFilters = Boolean(
    filters.search.trim() || filters.careerId || filters.provenance || filters.year
  );

  const filteredProjects = allProjects.filter((p) => {
    const title = p.title || '';
    const authors = Array.isArray(p.authors) ? p.authors : [];

    const matchesSearch =
      title.toLowerCase().includes(filters.search.toLowerCase()) ||
      authors.some((a) => a.toLowerCase().includes(filters.search.toLowerCase()));
    const matchesCareer = !filters.careerId || p.careerId === filters.careerId;
    const matchesYear = !filters.year || (p.year && p.year.toString() === filters.year);
    const matchesProvenance = !filters.provenance || p.provenance === filters.provenance;
    return matchesSearch && matchesCareer && matchesYear && matchesProvenance;
  });

  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);
  const startIndex = (Number(currentPage) - 1) * Number(itemsPerPage);
  const paginatedProjects = filteredProjects.slice(startIndex, startIndex + Number(itemsPerPage));

  const years = Array.from(new Set(allProjects.map((p) => p.year).filter(Boolean))).sort(
    (a: any, b: any) => b - a
  );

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
    { label: 'Proyectos', value: stats.projects, icon: BookOpen, color: 'text-blue-700', bg: 'bg-blue-50' },
    { label: 'Carreras', value: stats.careers, icon: GraduationCap, color: 'text-indigo-700', bg: 'bg-indigo-50' },
    { label: 'Usuarios', value: stats.users, icon: Users, color: 'text-slate-700', bg: 'bg-slate-100' },
  ];

  return (
    <div className="p-6">
      <div className="mb-8 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Panel de Administración</h2>
          <p className="text-sm text-slate-500 font-medium">Resumen general del estado del repositorio institucional.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start xl:self-auto">
          <div className="flex items-center space-x-2 bg-slate-900 text-slate-100 px-4 py-2.5 rounded-2xl border border-slate-800 shadow-sm">
            <Cloud className="h-4 w-4 text-sky-400" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Firebase Activo</span>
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
            className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80 flex items-center space-x-4 h-full"
          >
            <div className={`p-4 rounded-xl ${stat.bg} ${stat.color}`}>
              <stat.icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 leading-none mb-1.5">{stat.label}</p>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums leading-none">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Barra de búsqueda idéntica a la pantalla de inicio */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 mb-8 text-left">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <div className="md:col-span-2 lg:col-span-2 space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Búsqueda General</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                placeholder="Buscar por título o autor..."
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium"
                value={filters.search}
                onChange={(e) => {
                  setFilters({ ...filters, search: e.target.value });
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Carreras o PNF</label>
            <select
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium appearance-none cursor-pointer"
              value={filters.careerId}
              onChange={(e) => {
                setFilters({ ...filters, careerId: e.target.value });
                setCurrentPage(1);
              }}
            >
              <option value="">Todas las Carreras</option>
              {(Array.from(new Map(careers.map((c) => [c.name, c])).values()) as Career[])
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Procedencia</label>
            <select
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium appearance-none cursor-pointer"
              value={filters.provenance}
              onChange={(e) => {
                setFilters({ ...filters, provenance: e.target.value });
                setCurrentPage(1);
              }}
            >
              <option value="">Todas las Sedes</option>
              {Object.values(Provenance).map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Año de Publicación</label>
            <select
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium appearance-none cursor-pointer"
              value={filters.year}
              onChange={(e) => {
                setFilters({ ...filters, year: e.target.value });
                setCurrentPage(1);
              }}
            >
              <option value="">Todos los Años</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Resultados en vivo cuando hay filtros activos */}
      {hasActiveFilters && (
        <div className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <p className="text-sm font-bold text-gray-700">
              Resultados encontrados: <span className="text-blue-600">{filteredProjects.length}</span>
            </p>
            <button
              type="button"
              onClick={() => {
                setFilters({ search: '', careerId: '', year: '', provenance: '' });
                setCurrentPage(1);
              }}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Limpiar filtros</span>
            </button>
          </div>

          {filteredProjects.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedProjects.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow relative overflow-hidden group h-full flex flex-col"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider border border-blue-100">
                        {p.type}
                      </span>
                      <div className="flex items-center text-blue-600 bg-blue-50/50 px-2 py-1 rounded-lg gap-1.5 text-[11px] font-bold border border-blue-100">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Año: {p.year}</span>
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-gray-900 mb-2 line-clamp-2 leading-tight group-hover:text-blue-600 transition-colors">
                      {p.title}
                    </h3>

                    <p className="text-xs text-gray-500 mb-4 line-clamp-3 font-medium">
                      {p.abstract}
                    </p>

                    <div className="mt-auto space-y-2">
                      <div className="flex items-center text-gray-600 gap-2">
                        <MapPin className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                        <span className="text-xs font-semibold truncate text-gray-700">{p.provenance}</span>
                      </div>
                      <div className="flex items-center text-gray-600 gap-2">
                        <Tag className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                        <span className="text-xs font-semibold truncate text-gray-700">
                          {careers.find((c) => c.id === p.careerId)?.name || 'Carrera Desconocida'}
                        </span>
                      </div>
                      <div className="flex items-center text-gray-600 gap-2">
                        <BookOpen className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                        <span className="text-xs font-medium truncate text-gray-700">
                          {Array.isArray(p.authors) ? p.authors.join(', ') : 'Desconocido'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex gap-3">
                      <Link
                        to={`/project/${p.id}`}
                        className="flex-1 py-2.5 bg-gray-50 text-gray-900 text-sm font-bold rounded-xl text-center hover:bg-blue-50 hover:text-blue-600 transition-all border border-gray-100"
                      >
                        Ver Detalles
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 pt-6">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((prev) => prev - 1)}
                    className="p-2 rounded-xl border border-gray-200 bg-white disabled:opacity-30 hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <div className="flex items-center gap-2">
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => setCurrentPage(i + 1)}
                        className={`w-10 h-10 rounded-xl font-bold text-sm transition-all cursor-pointer ${
                          currentPage === i + 1
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                            : 'bg-white text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((prev) => prev + 1)}
                    className="p-2 rounded-xl border border-gray-200 bg-white disabled:opacity-30 hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
              <div className="bg-gray-50 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3">
                <Search className="h-7 w-7 text-gray-300" />
              </div>
              <p className="text-gray-500 font-medium text-sm">No se encontraron proyectos con esos criterios.</p>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden h-full flex flex-col">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-slate-100 rounded-xl">
                <Clock className="h-5 w-5 text-slate-700" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">Actividad Reciente</h3>
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              Últimos {recentProjects.length}
            </span>
          </div>
          <div className="flex-1">
            <div className="divide-y divide-slate-100">
              {recentProjects.map((p) => (
                <div key={p.id} className="p-6 hover:bg-slate-50/80 transition-all group">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="flex-shrink-0">
                      <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl group-hover:border-blue-200 group-hover:bg-blue-50/50 transition-colors">
                        <BookOpen className="h-5 w-5 text-blue-700" />
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
                        <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1">
                          {p.title}
                        </h4>
                        <div className="flex items-center space-x-1.5 text-emerald-700 text-xs font-semibold shrink-0">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Publicado</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        <div className="flex items-center text-slate-500 space-x-1.5">
                          <User className="h-3.5 w-3.5 text-blue-600" />
                          <span className="text-xs font-medium">
                            <span className="text-slate-400 mr-1">Por:</span>
                            {p.uploadedByName || 'Sistema'}
                          </span>
                        </div>

                        <div className="flex items-center text-slate-500 space-x-1.5">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          <span className="text-xs font-medium text-slate-600 truncate max-w-[150px]">
                            {p.provenance}
                          </span>
                        </div>

                        <div className="flex items-center text-slate-400 space-x-1.5 ml-auto">
                          <Calendar className="h-3.5 w-3.5" />
                          <span className="text-xs font-medium tabular-nums">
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
                <div className="inline-flex p-4 bg-slate-50 rounded-full mb-3">
                  <Clock className="h-8 w-8 text-slate-300" />
                </div>
                <p className="text-slate-400 text-sm font-semibold">No hay actividad reciente</p>
              </div>
            )}
          </div>
        </div>

        {/* System Info */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 rounded-2xl p-8 text-white shadow-lg shadow-slate-900/15 border border-slate-800 relative overflow-hidden h-full">
          <div className="relative z-10">
            <h3 className="text-xl font-extrabold mb-4 tracking-tight">Estado del Sistema</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="text-sm font-medium text-slate-300">Versión</span>
                <span className="font-bold text-white tabular-nums">v3.0.0 (Cloud)</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="text-sm font-medium text-slate-300">Base de Datos</span>
                <span className="font-bold text-white">Firebase Firestore</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="text-sm font-medium text-slate-300">Autenticación</span>
                <span className="font-bold text-white">Firebase Auth (Google)</span>
              </div>
              <div className="mt-8">
                <p className="text-xs font-medium text-slate-300 mb-2">Persistencia en la Nube</p>
                <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-400 w-full h-full rounded-full" />
                </div>
                <p className="text-xs mt-2 font-medium text-sky-300">
                  Sincronizado con Firestore Cloud
                </p>
              </div>
            </div>
          </div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/15 rounded-full -mr-16 -mt-16 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-sky-400/10 rounded-full -ml-12 -mb-12 blur-2xl" />
        </div>
      </div>
    </div>
  );
}
