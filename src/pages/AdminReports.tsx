import React, { useState, useEffect } from 'react';
import { projectService, careerService } from '../services/firestoreService';
import { Project, Career, Provenance } from '../types';
import { FileText, Download, Filter, Calendar, RefreshCcw } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { motion } from 'motion/react';

export default function AdminReports() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingPreview, setUpdatingPreview] = useState(false);
  const [filters, setFilters] = useState({
    careerId: '',
    yearStart: '',
    yearEnd: '',
    provenance: ''
  });

  const [activeFilters, setActiveFilters] = useState({ ...filters });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [p, c] = await Promise.all([
      projectService.getAll(),
      careerService.getAll()
    ]);
    setProjects(p);
    setCareers(c);
    setLoading(false);
  };

  const filteredProjects = projects.filter(p => {
    const matchesCareer = !activeFilters.careerId || p.careerId === activeFilters.careerId;
    const matchesYearStart = !activeFilters.yearStart || p.year >= parseInt(activeFilters.yearStart);
    const matchesYearEnd = !activeFilters.yearEnd || p.year <= parseInt(activeFilters.yearEnd);
    const matchesProvenance = !activeFilters.provenance || p.provenance === activeFilters.provenance;
    return matchesCareer && matchesYearStart && matchesYearEnd && matchesProvenance;
  });

  const handleUpdatePreview = () => {
    setUpdatingPreview(true);
    // Add a small delay for visual feedback
    setTimeout(() => {
      setActiveFilters({ ...filters });
      setUpdatingPreview(false);
    }, 400);
  };

  const handleGeneratePDF = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.setTextColor(31, 41, 55);
    doc.text("Reporte de Trabajos de Grado - UPTM Kleber Ramírez", 105, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setTextColor(107, 114, 128);
    doc.text(`Generado el: ${new Date().toLocaleString()}`, 105, 28, { align: 'center' });

    // Filter Info in PDF
    let filterDescription = "Filtros aplicados: ";
    const filterParts = [];
    if (activeFilters.careerId) filterParts.push(`Carrera: ${careers.find(c => c.id === activeFilters.careerId)?.name}`);
    if (activeFilters.yearStart) filterParts.push(`Desde: ${activeFilters.yearStart}`);
    if (activeFilters.yearEnd) filterParts.push(`Hasta: ${activeFilters.yearEnd}`);
    if (activeFilters.provenance) filterParts.push(`Sede: ${activeFilters.provenance}`);
    
    if (filterParts.length > 0) {
      doc.setFontSize(8);
      doc.text(filterDescription + filterParts.join(' | '), 105, 34, { align: 'center' });
    }

    const tableData = filteredProjects.map(p => {
      const authors = Array.isArray(p.authors) ? p.authors : [];
      return [
        p.title || 'Sin Título',
        authors.join(', '),
        p.year || 'N/A',
        careers.find(c => c.id === p.careerId)?.name || 'N/A',
        p.type || 'N/A',
        p.provenance || 'N/A'
      ];
    });

    autoTable(doc, {
      startY: filterParts.length > 0 ? 40 : 36,
      head: [['Título', 'Autor(es)', 'Año', 'Carrera', 'Tipo', 'Sede']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7 },
      columnStyles: {
        0: { cellWidth: 70 },
        1: { cellWidth: 40 }
      },
      margin: { top: 40 }
    });

    const pageCount = (doc.internal as any).getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(156, 163, 175);
        doc.text(`Página ${i} de ${pageCount}`, 105, 285, { align: 'center' });
    }

    doc.save(`Reporte_UPTM_${new Date().getTime()}.pdf`);
  };

  return (
    <div className="p-6">
      <div className="mb-8">
        <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">Generación de Reportes</h2>
        <p className="text-sm text-gray-500 font-medium">Extrae información detallada sobre el repositorio institucional.</p>
      </div>

      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 mb-8">
        <div className="flex items-center space-x-2 mb-6">
           <Filter className="h-5 w-5 text-blue-600" />
           <h3 className="text-lg font-bold text-gray-900">Configuración del Reporte</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Carrera / PNF</label>
            <select
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none cursor-pointer"
              value={filters.careerId}
              onChange={(e) => setFilters({ ...filters, careerId: e.target.value })}
            >
              <option value="">Todas las Carreras</option>
              {(Array.from(new Map(careers.map(c => [c.name, c])).values()) as Career[])
                .sort((a, b) => a.name.localeCompare(b.name))
                .map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Procedencia</label>
            <select
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none cursor-pointer"
              value={filters.provenance}
              onChange={(e) => setFilters({ ...filters, provenance: e.target.value })}
            >
              <option value="">Todas las Sedes</option>
              {Object.values(Provenance).map(prov => (
                <option key={prov} value={prov}>{prov}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Desde el año</label>
            <input
              type="number"
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium"
              placeholder="Ej. 2020"
              value={filters.yearStart}
              onChange={(e) => setFilters({ ...filters, yearStart: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Hasta el año</label>
            <input
              type="number"
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium"
              placeholder="Ej. 2024"
              value={filters.yearEnd}
              onChange={(e) => setFilters({ ...filters, yearEnd: e.target.value })}
            />
          </div>
        </div>
        
        <div className="mt-10 flex flex-wrap gap-4 border-t border-gray-100 pt-8">
           <button
             onClick={handleUpdatePreview}
             disabled={loading || updatingPreview}
             className="flex-1 md:flex-none flex items-center justify-center space-x-2 bg-white text-blue-600 border-2 border-blue-100 px-8 py-4 rounded-2xl font-bold hover:bg-blue-50 transition-all disabled:opacity-50"
           >
             <RefreshCcw className={`h-5 w-5 ${updatingPreview ? 'animate-spin' : ''}`} />
             <span>Actualizar Vista Previa</span>
           </button>
           <button
             onClick={handleGeneratePDF}
             disabled={filteredProjects.length === 0 || loading || updatingPreview}
             className="flex-1 md:flex-none flex items-center justify-center space-x-2 bg-blue-600 text-white px-10 py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50 disabled:shadow-none"
           >
             <Download className="h-5 w-5" />
             <span>Generar Reporte PDF</span>
           </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-8 py-6 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
           <div>
              <h3 className="text-lg font-bold text-gray-900 tracking-tight">Vista Previa del Reporte</h3>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                 {loading ? 'Cargando datos...' : `${filteredProjects.length} trabajos encontrados para los criterios seleccionados`}
              </p>
           </div>
           <div className="flex items-center space-x-3">
              <button 
                onClick={() => {
                  setFilters({ careerId: '', yearStart: '', yearEnd: '', provenance: '' });
                  setActiveFilters({ careerId: '', yearStart: '', yearEnd: '', provenance: '' });
                }}
                className="text-[10px] font-bold text-blue-600 uppercase tracking-widest hover:text-blue-700 transition-colors disabled:text-gray-300"
                disabled={(!filters.careerId && !filters.yearStart && !filters.yearEnd && !filters.provenance) || loading}
              >
                Limpiar Filtros
              </button>
              <div className="h-4 w-px bg-gray-200"></div>
              <FileText className="h-5 w-5 text-gray-400" />
           </div>
        </div>
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-8 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Título del Proyecto</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Autor(es)</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Año</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Carrera</th>
                <th className="px-8 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100 text-right">Procedencia</th>
              </tr>
            </thead>
            <tbody>
              {loading || updatingPreview ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-8 py-4 border-b border-gray-50"><div className="h-4 bg-gray-100 rounded w-3/4"></div></td>
                    <td className="px-6 py-4 border-b border-gray-50"><div className="h-4 bg-gray-100 rounded w-1/2"></div></td>
                    <td className="px-6 py-4 border-b border-gray-50"><div className="h-4 bg-gray-100 rounded w-8"></div></td>
                    <td className="px-6 py-4 border-b border-gray-50"><div className="h-4 bg-gray-100 rounded w-1/3"></div></td>
                    <td className="px-8 py-4 border-b border-gray-50 text-right"><div className="h-4 bg-gray-100 rounded-full w-16 ml-auto"></div></td>
                  </tr>
                ))
              ) : filteredProjects.length > 0 ? (
                filteredProjects.map((p) => (
                  <tr key={p.id} className="group hover:bg-blue-50/30 transition-all">
                    <td className="px-8 py-4 border-b border-gray-50">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-gray-900 line-clamp-1">{p.title}</span>
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{p.type}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 border-b border-gray-50">
                      <span className="text-xs font-medium text-gray-600 line-clamp-1">
                        {Array.isArray(p.authors) ? p.authors.join(', ') : 'Desconocido'}
                      </span>
                    </td>
                    <td className="px-6 py-4 border-b border-gray-50">
                      <span className="text-xs font-bold text-blue-600">{p.year}</span>
                    </td>
                    <td className="px-6 py-4 border-b border-gray-50">
                      <span className="text-xs font-medium text-gray-600">
                        {careers.find(c => c.id === p.careerId)?.name || 'N/A'}
                      </span>
                    </td>
                    <td className="px-8 py-4 border-b border-gray-50 text-right text-gray-900">
                      <span className="px-3 py-1 bg-gray-100 text-gray-500 rounded-full text-[9px] font-bold uppercase tracking-widest whitespace-nowrap">
                        {p.provenance}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                        <Filter className="h-8 w-8 text-gray-200" />
                      </div>
                      <p className="text-gray-400 font-medium text-sm">No se encontraron proyectos con los filtros aplicados.</p>
                      <button 
                        onClick={() => {
                          setFilters({ careerId: '', yearStart: '', yearEnd: '', provenance: '' });
                          setActiveFilters({ careerId: '', yearStart: '', yearEnd: '', provenance: '' });
                        }}
                        className="mt-4 text-xs font-bold text-blue-600 hover:underline"
                      >
                        Mostrar todos los proyectos
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {filteredProjects.length > 0 && !loading && !updatingPreview && (
          <div className="px-8 py-4 bg-gray-50/50 border-t border-gray-100 flex justify-between items-center">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total: {filteredProjects.length} trabajos seleccionados</span>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest italic">Documento listo para exportar</span>
          </div>
        )}
      </div>
    </div>
  );
}
