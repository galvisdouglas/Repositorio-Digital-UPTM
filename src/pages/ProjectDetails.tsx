import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, User, GraduationCap, FileText, Printer } from 'lucide-react';
import { projectService, careerService } from '../services/firestoreService';
import { Project, Career } from '../types';
import { motion } from 'motion/react';
import { jsPDF } from 'jspdf';

export default function ProjectDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [career, setCareer] = useState<Career | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) loadProject(id);
  }, [id]);

  const loadProject = async (projectId: string) => {
    setLoading(true);
    const p = await projectService.getById(projectId);
    if (p) {
      setProject(p);
      const careers = await careerService.getAll();
      setCareer(careers.find(c => c.id === p.careerId) || null);
    } else {
      navigate('/');
    }
    setLoading(false);
  };

  const handleDownloadSummary = () => {
    if (!project) return;
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(31, 41, 55); // gray-800
    doc.text("Resumen de Proyecto", 105, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setTextColor(107, 114, 128); // gray-500
    doc.text("UPTM Kléber Ramírez - Repositorio Digital", 105, 26, { align: 'center' });
    
    // Title
    doc.setFontSize(16);
    doc.setTextColor(37, 99, 235); // blue-600
    const titleLines = doc.splitTextToSize(project.title, 170);
    doc.text(titleLines, 20, 45);
    
    // Content
    const startY = 45 + (titleLines.length * 7) + 15;
    doc.setFontSize(12);
    doc.setTextColor(55, 65, 81); // gray-700
    
    doc.setFont('helvetica', 'bold');
    doc.text("Autor(es):", 20, startY);
    doc.setFont('helvetica', 'normal');
    const authors = Array.isArray(project.authors) ? project.authors : [];
    doc.text(authors.join(', '), 60, startY);
    
    doc.setFont('helvetica', 'bold');
    doc.text("Año:", 20, startY + 10);
    doc.setFont('helvetica', 'normal');
    doc.text((project.year || '').toString(), 60, startY + 10);
    
    doc.setFont('helvetica', 'bold');
    doc.text("Carrera/PNF:", 20, startY + 20);
    doc.setFont('helvetica', 'normal');
    doc.text(career?.name || 'N/A', 60, startY + 20);

    doc.setFont('helvetica', 'bold');
    doc.text("Nivel Académico:", 20, startY + 30);
    doc.setFont('helvetica', 'normal');
    doc.text(project.academicLevel || 'N/A', 60, startY + 30);

    doc.setFont('helvetica', 'bold');
    doc.text("Procedencia:", 20, startY + 40);
    doc.setFont('helvetica', 'normal');
    doc.text(project.provenance || 'N/A', 60, startY + 40);
    
    doc.setFont('helvetica', 'bold');
    doc.text("Tipo:", 20, startY + 50);
    doc.setFont('helvetica', 'normal');
    doc.text(project.type || 'Proyecto', 60, startY + 50);

    doc.setFont('helvetica', 'bold');
    doc.text("Registrado por:", 20, startY + 60);
    doc.setFont('helvetica', 'normal');
    
    let dateStr = 'N/A';
    try {
      const date = project.createdAt?.toDate ? project.createdAt.toDate() : new Date(project.createdAt);
      dateStr = isNaN(date.getTime()) ? 'N/A' : date.toLocaleString();
    } catch(e) {}

    doc.text(`${project.uploadedByName || 'Desconocido'} el ${dateStr}`, 60, startY + 60);
    
    doc.setFont('helvetica', 'bold');
    doc.text("Resumen:", 20, startY + 75);
    doc.setFont('helvetica', 'normal');
    const abstractLines = doc.splitTextToSize(project.abstract || '', 170);
    doc.text(abstractLines, 20, startY + 82);
    
    // Footer
    doc.setFontSize(10);
    doc.setTextColor(156, 163, 175);
    doc.text(`Generado el ${new Date().toLocaleDateString()}`, 105, 280, { align: 'center' });
    
    doc.save(`Proyecto_${project.year}_${project.title.substring(0, 20)}.pdf`);
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  );

  if (!project) return null;

  return (
    <div 
      className="min-h-screen bg-fixed bg-cover bg-center py-12"
      style={{ 
        backgroundImage: 'linear-gradient(rgba(248, 250, 252, 0.85), rgba(248, 250, 252, 0.85)), url("https://images.unsplash.com/photo-1506765515384-028b60a970df?auto=format&fit=crop&q=80")' 
      }}
    >
      <div className="max-w-4xl mx-auto px-4">
        <Link to="/" className="inline-flex items-center text-gray-500 hover:text-blue-600 font-medium mb-8 transition-colors group">
          <ArrowLeft className="h-4 w-4 mr-2 group-hover:-translate-x-1 transition-transform" />
          Volver al buscador
        </Link>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-gray-100 overflow-hidden"
        >
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-8 py-10 text-white">
            <span className="inline-block bg-white/20 backdrop-blur-sm text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest mb-4">
              {project.type}
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold leading-tight tracking-tight">
              {project.title}
            </h1>
          </div>

          <div className="p-8 md:p-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
              <div className="flex items-start space-x-3 bg-gray-50 p-4 rounded-2xl group border border-transparent hover:border-blue-100 transition-all">
                <User className="h-6 w-6 text-blue-500 mt-1" />
                <div>
                  <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Autor(es)</h4>
                  <p className="text-gray-900 font-bold leading-tight">{Array.isArray(project.authors) ? project.authors.join(', ') : 'Desconocido'}</p>
                </div>
              </div>
              <div className="flex items-start space-x-3 bg-gray-50 p-4 rounded-2xl group border border-transparent hover:border-blue-100 transition-all">
                <Calendar className="h-6 w-6 text-blue-500 mt-1" />
                <div>
                  <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Año de Publicación</h4>
                  <p className="text-gray-900 font-bold leading-tight">{project.year}</p>
                </div>
              </div>
              <div className="flex items-start space-x-3 bg-gray-50 p-4 rounded-2xl group border border-transparent hover:border-blue-100 transition-all">
                <GraduationCap className="h-6 w-6 text-blue-500 mt-1" />
                <div>
                  <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Carrera / PNF</h4>
                  <p className="text-gray-900 font-bold leading-tight">{career?.name || 'Cargando...'}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
              <div className="flex items-start space-x-3 bg-gray-50 p-4 rounded-2xl group border border-transparent hover:border-blue-100 transition-all">
                <GraduationCap className="h-6 w-6 text-indigo-500 mt-1" />
                <div>
                  <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Nivel Académico</h4>
                  <p className="text-gray-900 font-bold leading-tight">{project.academicLevel || 'No especificado'}</p>
                </div>
              </div>
              <div className="flex items-start space-x-3 bg-gray-50 p-4 rounded-2xl group border border-transparent hover:border-blue-100 transition-all">
                <FileText className="h-6 w-6 text-indigo-500 mt-1" />
                <div>
                  <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Procedencia</h4>
                  <p className="text-gray-900 font-bold leading-tight">{project.provenance || 'No especificada'}</p>
                </div>
              </div>
            </div>

            <div className="mb-12">
              <div className="flex items-center space-x-2 mb-6">
                <FileText className="h-5 w-5 text-gray-400" />
                <h2 className="text-xl font-bold text-gray-900">Resumen del Proyecto</h2>
              </div>
              <div className="bg-slate-50/50 rounded-2xl p-6 md:p-8 border border-gray-100">
                <p className="text-gray-700 leading-relaxed text-lg font-medium whitespace-pre-wrap">
                  {project.abstract}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-8 border-t border-gray-100">
              <div className="flex-1 text-sm text-gray-400 font-medium italic">
                Registrado por {project.uploadedByName || 'Admin'} el {new Date(project.createdAt?.seconds * 1000 || project.createdAt).toLocaleString()}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-8 border-t border-gray-100">
              <button 
                onClick={handleDownloadSummary}
                className="flex-1 bg-white text-gray-900 h-14 rounded-2xl font-bold flex items-center justify-center space-x-2 hover:bg-gray-50 transition-all border-2 border-gray-200 active:scale-[0.98]"
                title="Descargar Ficha de Registro"
              >
                <FileText className="h-5 w-5 text-gray-500" />
                <span>Ficha de Registro (Resumen)</span>
              </button>
              <button 
                onClick={() => window.print()}
                className="w-14 h-14 bg-gray-50 text-gray-400 rounded-2xl flex items-center justify-center hover:bg-gray-100 transition-all border border-gray-100"
                title="Imprimir"
              >
                <Printer className="h-5 w-5" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
