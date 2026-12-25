import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, BookOpen, Clock, Tag, ChevronLeft, ChevronRight, Users, MapPin } from 'lucide-react';
import { projectService, careerService } from '../services/firestoreService';
import { useSettings } from '../contexts/SettingsContext';
import { Project, Career, Provenance } from '../types';
import { motion, AnimatePresence } from 'motion/react';

export default function Home() {
  const { settings } = useSettings();
  const [projects, setProjects] = useState<Project[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    careerId: '',
    year: '',
    provenance: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [fetchedProjects, fetchedCareers] = await Promise.all([
      projectService.getAll(),
      careerService.getAll()
    ]);
    setProjects(fetchedProjects);
    setCareers(fetchedCareers);
    setLoading(false);
  };

  const filteredProjects = projects.filter(p => {
    const title = p.title || '';
    const authors = Array.isArray(p.authors) ? p.authors : [];
    
    const matchesSearch = title.toLowerCase().includes(filters.search.toLowerCase()) ||
                          authors.some(a => a.toLowerCase().includes(filters.search.toLowerCase()));
    const matchesCareer = !filters.careerId || p.careerId === filters.careerId;
    const matchesYear = !filters.year || (p.year && p.year.toString() === filters.year);
    const matchesProvenance = !filters.provenance || p.provenance === filters.provenance;
    return matchesSearch && matchesCareer && matchesYear && matchesProvenance;
  });

  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);
  const startIndex = (Number(currentPage) - 1) * Number(itemsPerPage);
  const paginatedProjects = filteredProjects.slice(startIndex, startIndex + Number(itemsPerPage));

  const years = Array.from(new Set(projects.map(p => p.year).filter(Boolean))).sort((a: any, b: any) => b - a);

  return (
    <div 
      className="min-h-screen bg-fixed bg-cover bg-center"
      style={{ 
        backgroundImage: 'linear-gradient(rgba(248, 250, 252, 0.85), rgba(248, 250, 252, 0.85)), url("https://images.unsplash.com/photo-1506765515384-028b60a970df?auto=format&fit=crop&q=80")' 
      }}
    >
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-4 tracking-tight">
            {settings?.title || 'Repositorio Digital de Proyectos UPTM'}
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto font-medium">
            {settings?.subtitle || 'Accede a los proyectos, tesis y trabajos especiales de grado de los egresados de la Universidad Politécnica Territorial del Estado Mérida Kléber Ramírez.'}
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8 text-left">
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
                {(Array.from(new Map(careers.map(c => [c.name, c])).values()) as Career[])
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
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
                {Object.values(Provenance).map(prov => (
                  <option key={prov} value={prov}>{prov}</option>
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
                {years.map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="bg-white h-64 rounded-2xl animate-pulse shadow-sm border border-gray-100" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              <AnimatePresence mode="wait">
                {paginatedProjects.map((p, idx) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: idx * 0.05 }}
                    className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow relative overflow-hidden group h-full flex flex-col"
                  >
                    <div className="absolute top-0 left-0 w-1 h-full bg-blue-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                    
                    <div className="flex justify-between items-start mb-4">
                      <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider border border-blue-100">
                        {p.type}
                      </span>
                      <div className="flex items-center text-blue-600 bg-blue-50/50 px-2 py-1 rounded-lg gap-1.5 text-[11px] font-bold border border-blue-100">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Año: {p.year}</span>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2 leading-tight group-hover:text-blue-600 transition-colors">
                      {p.title}
                    </h3>
                    
                    <p className="text-sm text-gray-500 mb-4 line-clamp-3 font-medium">
                      {p.abstract}
                    </p>

                    <div className="mt-auto space-y-3">
                      <div className="flex items-center text-gray-600 gap-2">
                        <MapPin className="h-4 w-4 text-amber-500" />
                        <span className="text-xs font-semibold truncate text-gray-700">
                          <span className="text-gray-400 font-extrabold uppercase text-[9px] mr-1.5 inline-block">Sede:</span>
                          {p.provenance}
                        </span>
                      </div>
                      <div className="flex items-center text-gray-600 gap-2">
                        <Tag className="h-4 w-4 text-blue-500" />
                        <span className="text-xs font-semibold truncate text-gray-700">
                          <span className="text-gray-400 font-extrabold uppercase text-[9px] mr-1.5 inline-block">PNF:</span>
                          {careers.find(c => c.id === p.careerId)?.name || 'Carrera Desconocida'}
                        </span>
                      </div>
                      {p.uploadedByName && (
                        <div className="flex flex-col text-gray-600">
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-green-500" />
                            <span className="text-xs font-medium truncate text-gray-700">
                              <span className="text-gray-400 font-extrabold uppercase text-[9px] mr-1.5 inline-block">Registrado por:</span>
                              {p.uploadedByName}
                            </span>
                          </div>
                          {p.createdAt && (
                            <div className="flex items-center gap-2 mt-1 ml-6">
                              <Clock className="h-3 w-3 text-gray-400" />
                              <span className="text-[10px] text-gray-500">
                                {p.createdAt.toDate ? p.createdAt.toDate().toLocaleString('es-VE') : new Date(p.createdAt).toLocaleString('es-VE')}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                      <div className="flex items-center text-gray-600 gap-2">
                        <BookOpen className="h-4 w-4 text-indigo-500" />
                        <span className="text-xs font-medium truncate text-gray-700">
                          <span className="text-gray-400 font-extrabold uppercase text-[9px] mr-1.5 inline-block">Autor(es):</span>
                          {Array.isArray(p.authors) ? p.authors.join(', ') : 'Desconocido'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex gap-3">
                      <Link
                        to={`/project/${p.id}`}
                        className="flex-1 py-2.5 bg-gray-50 text-gray-900 text-sm font-bold rounded-xl text-center hover:bg-blue-50 hover:text-blue-600 transition-all border border-gray-100"
                      >
                        Ver Detalles
                      </Link>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-4 py-8">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => prev - 1)}
                  className="p-2 rounded-xl border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-2">
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`w-10 h-10 rounded-xl font-bold text-sm transition-all ${
                        currentPage === i + 1 
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
                        : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => prev + 1)}
                  className="p-2 rounded-xl border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}

            {filteredProjects.length === 0 && !loading && (
              <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="h-8 w-8 text-gray-300" />
                </div>
                <p className="text-gray-500 font-medium">No se encontraron proyectos con esos criterios.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
