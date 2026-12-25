import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { careerService, projectService } from '../services/firestoreService';
import { Career, Project } from '../types';
import {
  BookOpen,
  GraduationCap,
  FileText,
  Clock,
  Eye,
  ArrowRight,
  Calendar,
  MapPin,
  Users,
  Shield,
  Search,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';

export default function ViewerDashboard() {
  const { profile } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [p, c] = await Promise.all([
          projectService.getAll(),
          careerService.getAll(),
        ]);
        setProjects(p);
        setCareers(c);
      } catch (err) {
        console.error('Error cargando resumen para Viewer:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const uniqueCareerCount = useMemo(() => {
    const names = new Set(careers.map((c) => c.name.trim().toLowerCase()).filter(Boolean));
    return names.size;
  }, [careers]);

  const latestYear = useMemo(() => {
    if (projects.length === 0) return new Date().getFullYear();
    return Math.max(...projects.map((p) => Number(p.year) || 0));
  }, [projects]);

  const recentProjects = useMemo(() => projects.slice(0, 5), [projects]);

  const statCards = [
    {
      label: 'Proyectos Disponibles',
      value: loading ? '...' : projects.length,
      icon: BookOpen,
      color: 'text-pink-700',
      bg: 'bg-pink-100/80',
    },
    {
      label: 'Carreras / PNF',
      value: loading ? '...' : uniqueCareerCount,
      icon: GraduationCap,
      color: 'text-rose-700',
      bg: 'bg-rose-100/80',
    },
    {
      label: 'Año Más Reciente',
      value: loading ? '...' : latestYear,
      icon: Calendar,
      color: 'text-fuchsia-700',
      bg: 'bg-fuchsia-100/70',
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            Panel de Consulta
          </h2>
          <p className="text-sm text-gray-500 font-medium">
            Bienvenido{profile?.fullName ? `, ${profile.fullName}` : ''}. Consulta el repositorio institucional y elabora reportes en PDF.
          </p>
        </div>
        <div className="flex items-center space-x-2 bg-pink-100 text-pink-800 px-4 py-2 rounded-2xl border border-pink-200 self-start">
          <Eye className="h-4 w-4 text-pink-600" />
          <span className="text-[10px] font-black uppercase tracking-widest">Rol Viewer · Solo Lectura</span>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {statCards.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.08 }}
            className="bg-white/95 p-6 rounded-3xl shadow-sm border border-pink-100 flex items-center space-x-4"
          >
            <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color}`}>
              <stat.icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-pink-700/70 uppercase tracking-widest leading-none mb-1">
                {stat.label}
              </p>
              <p className="text-2xl font-extrabold text-gray-900 leading-none">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Link
          to="/admin/projects"
          className="group bg-white/95 p-7 rounded-3xl shadow-sm border border-pink-100 hover:border-pink-300 hover:shadow-md transition-all flex items-center justify-between gap-4"
        >
          <div className="flex items-center space-x-4">
            <div className="p-4 bg-pink-100/80 text-pink-600 rounded-2xl group-hover:bg-pink-500 group-hover:text-white transition-colors">
              <Search className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-gray-900 group-hover:text-pink-700 transition-colors">
                Consultar Proyectos
              </h3>
              <p className="text-xs text-gray-500 font-medium mt-1">
                Busca, filtra por PNF, sede o año y descarga resúmenes o documentos completos en PDF.
              </p>
            </div>
          </div>
          <ArrowRight className="h-5 w-5 text-pink-300 group-hover:text-pink-600 group-hover:translate-x-1 transition-all shrink-0" />
        </Link>

        <Link
          to="/admin/reports"
          className="group bg-white/95 p-7 rounded-3xl shadow-sm border border-pink-100 hover:border-rose-300 hover:shadow-md transition-all flex items-center justify-between gap-4"
        >
          <div className="flex items-center space-x-4">
            <div className="p-4 bg-rose-100/80 text-rose-600 rounded-2xl group-hover:bg-rose-500 group-hover:text-white transition-colors">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-gray-900 group-hover:text-rose-700 transition-colors">
                Elaborar Reportes
              </h3>
              <p className="text-xs text-gray-500 font-medium mt-1">
                Configura filtros personalizados y genera reportes institucionales en PDF.
              </p>
            </div>
          </div>
          <ArrowRight className="h-5 w-5 text-pink-300 group-hover:text-rose-600 group-hover:translate-x-1 transition-all shrink-0" />
        </Link>
      </div>

      {/* Recent Projects & Permissions Notice */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white/95 rounded-3xl shadow-sm border border-pink-100 overflow-hidden flex flex-col">
          <div className="px-6 py-5 border-b border-pink-100 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-pink-100/80 rounded-xl">
                <Clock className="h-5 w-5 text-pink-600" />
              </div>
              <h3 className="text-lg font-extrabold text-gray-900 tracking-tight">
                Proyectos Recientes
              </h3>
            </div>
            <Link
              to="/admin/projects"
              className="text-xs font-extrabold text-pink-600 hover:underline uppercase tracking-wider"
            >
              Ver todos
            </Link>
          </div>

          <div className="divide-y divide-pink-50 flex-1">
            {loading ? (
              <div className="p-8 space-y-4 animate-pulse">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-14 bg-pink-50 rounded-2xl" />
                ))}
              </div>
            ) : recentProjects.length > 0 ? (
              recentProjects.map((p) => (
                <Link
                  key={p.id}
                  to={`/project/${p.id}`}
                  className="block p-5 hover:bg-pink-50/50 transition-all group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="bg-pink-100 text-pink-700 text-[10px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider">
                          {p.type}
                        </span>
                        <span className="bg-rose-50 text-rose-700 text-[10px] font-bold px-2 py-0.5 rounded-lg">
                          {p.year}
                        </span>
                        <span className="text-[10px] font-bold text-rose-600 truncate">
                          {careers.find((c) => c.id === p.careerId)?.name || 'Sin Carrera'}
                        </span>
                      </div>
                      <h4 className="text-sm font-extrabold text-gray-900 group-hover:text-pink-700 transition-colors line-clamp-1">
                        {p.title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-500 font-medium">
                        <span className="flex items-center space-x-1 truncate max-w-[260px]">
                          <Users className="h-3.5 w-3.5 text-pink-400 shrink-0" />
                          <span className="truncate">
                            {Array.isArray(p.authors) ? p.authors.join(', ') : 'Desconocido'}
                          </span>
                        </span>
                        <span className="flex items-center space-x-1 truncate max-w-[200px]">
                          <MapPin className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                          <span className="truncate">{p.provenance || 'N/A'}</span>
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-pink-300 group-hover:text-pink-600 mt-1 shrink-0" />
                  </div>
                </Link>
              ))
            ) : (
              <div className="p-12 text-center text-gray-400 text-sm font-bold">
                No hay proyectos registrados todavía.
              </div>
            )}
          </div>
        </div>

        <div className="bg-gradient-to-br from-pink-400 to-rose-500 rounded-3xl p-8 text-white shadow-xl shadow-pink-200/70 relative overflow-hidden">
          <div className="relative z-10">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-pink-50" />
            </div>
            <h3 className="text-lg font-extrabold mb-2 tracking-tight">Permisos de tu Cuenta</h3>
            <p className="text-xs text-pink-50/95 leading-relaxed mb-6">
              Tu perfil tiene asignado el rol <strong className="text-white uppercase">Viewer</strong>.
            </p>
            <ul className="space-y-3 text-xs font-medium text-white/95">
              <li className="flex items-start space-x-2">
                <span className="text-pink-100 font-black">✓</span>
                <span>Consultar y filtrar todos los proyectos y tesis del repositorio.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-pink-100 font-black">✓</span>
                <span>Descargar resúmenes y archivos PDF completos.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-pink-100 font-black">✓</span>
                <span>Elaborar y exportar reportes personalizados en PDF.</span>
              </li>
              <li className="flex items-start space-x-2 text-pink-100/90">
                <span className="text-amber-200 font-black">×</span>
                <span>Sin permisos para crear, modificar o eliminar proyectos.</span>
              </li>
            </ul>
          </div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/15 rounded-full -mr-16 -mt-16 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-pink-200/25 rounded-full -ml-12 -mb-12 blur-2xl" />
        </div>
      </div>
    </div>
  );
}
