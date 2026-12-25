import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { projectService, careerService } from '../services/firestoreService';
import { storageService, MAX_CLOUD_PDF_SIZE } from '../services/storageService';
import { Project, Career, ProjectType, AcademicLevel, Provenance, UserRole } from '../types';
import { Plus, Search, Edit2, Trash2, X, Check, Filter, Upload, FileText, Loader2, Link as LinkIcon, Users, GraduationCap, ChevronLeft, ChevronRight, Clock, Download, AlertTriangle, Eye } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { jsPDF } from 'jspdf';

export default function AdminProjects() {
  const { user, profile, loading: authLoading } = useAuth();
  const currentUid = user?.uid || profile?.id || '';
  const isAdmin = profile?.role === UserRole.ADMIN;
  const isViewer = !profile || profile.role === UserRole.VIEWER;
  const canCreateProject = profile?.role === UserRole.ADMIN || profile?.role === UserRole.EDITOR;
  const canManageProject = (project: Project): boolean => {
    if (isAdmin) return true;
    if (profile?.role === UserRole.EDITOR) {
      return Boolean(currentUid) && project.uploadedBy === currentUid;
    }
    return false;
  };
  const [projects, setProjects] = useState<Project[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const RECORDS_PER_PAGE = 10;
  const [filters, setFilters] = useState({
    careerId: '',
    provenance: '',
    year: ''
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldToFocus, setFieldToFocus] = useState<string | null>(null);
  const [submissionStep, setSubmissionStep] = useState<'idle' | 'uploading' | 'saving'>('idle');
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [missingPdfProject, setMissingPdfProject] = useState<Project | null>(null);
  const [missingPdfExpectedName, setMissingPdfExpectedName] = useState('');
  const [quickPdfFile, setQuickPdfFile] = useState<File | null>(null);
  const [quickPdfLink, setQuickPdfLink] = useState('');
  const [quickPdfUploading, setQuickPdfUploading] = useState(false);
  const [quickPdfProgress, setQuickPdfProgress] = useState(0);
  const [quickPdfStatus, setQuickPdfStatus] = useState('');
  const [quickPdfError, setQuickPdfError] = useState('');

  const titleRef = useRef<HTMLInputElement>(null);
  const authorsRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);
  const careerIdRef = useRef<HTMLSelectElement>(null);
  const abstractRef = useRef<HTMLTextAreaElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    title: '',
    authors: '',
    year: new Date().getFullYear(),
    careerId: '',
    abstract: '',
    type: ProjectType.PROYECTO,
    academicLevel: AcademicLevel.TSU,
    provenance: Provenance.EJIDO,
    pdfUrl: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([
        projectService.getAll(),
        careerService.getAll()
      ]);
      setProjects(p);
      setCareers(c);
    } catch (error) {
      console.error("Error al cargar datos:", error);
      setErrorMessage("Error al cargar la información del sistema.");
      setIsErrorModalOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (project?: Project) => {
    if (!canCreateProject) {
      setErrorMessage("Tu rol de Viewer es de solo lectura. No puedes crear ni modificar proyectos.");
      setIsErrorModalOpen(true);
      return;
    }
    if (project) {
      if (!canManageProject(project)) {
        setErrorMessage("Solo puedes modificar los proyectos que tú mismo creaste.");
        setIsErrorModalOpen(true);
        return;
      }
      setEditingProject(project);
      setFormData({
        title: project.title,
        authors: project.authors.join(', '),
        year: project.year,
        careerId: project.careerId,
        abstract: project.abstract,
        type: project.type,
        academicLevel: project.academicLevel || AcademicLevel.TSU,
        provenance: (project.provenance as Provenance) || Provenance.EJIDO,
        pdfUrl: project.pdfUrl || ''
      });
    } else {
      setEditingProject(null);
      setFormData({
        title: '',
        authors: '',
        year: new Date().getFullYear(),
        careerId: '',
        abstract: '',
        type: ProjectType.PROYECTO,
        academicLevel: AcademicLevel.TSU,
        provenance: Provenance.EJIDO,
        pdfUrl: ''
      });
    }
    setIsModalOpen(true);
    setSelectedFile(null);
  };

  const handleResetForm = () => {
    setEditingProject(null);
    setFormData({
      title: '',
      authors: '',
      year: new Date().getFullYear(),
      careerId: '',
      abstract: '',
      type: ProjectType.PROYECTO,
      academicLevel: AcademicLevel.TSU,
      provenance: Provenance.EJIDO,
      pdfUrl: ''
    });
    setSelectedFile(null);
    setIsSuccessModalOpen(false);
    setIsModalOpen(true);
  };

  const closeErrorModal = () => {
    setIsErrorModalOpen(false);
    
    // Focus the field after a short delay to allow modal to close
    setTimeout(() => {
      if (fieldToFocus === 'title') titleRef.current?.focus();
      else if (fieldToFocus === 'authors') authorsRef.current?.focus();
      else if (fieldToFocus === 'year') yearRef.current?.focus();
      else if (fieldToFocus === 'careerId') careerIdRef.current?.focus();
      else if (fieldToFocus === 'abstract') abstractRef.current?.focus();
      else if (fieldToFocus === 'pdf') {
        pdfRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // Maybe try to focus the label or just scroll
      }
      setFieldToFocus(null);
    }, 100);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateProject) {
      setErrorMessage("Tu rol de Viewer es de solo lectura. No puedes guardar cambios en proyectos.");
      setIsErrorModalOpen(true);
      return;
    }
    
    // Validation with focus logic
    if (!formData.title.trim()) {
      setErrorMessage("El título del proyecto es obligatorio.");
      setFieldToFocus('title');
      setIsErrorModalOpen(true);
      return;
    }

    if (!formData.authors.trim()) {
      setErrorMessage("Debe indicar al menos un autor.");
      setFieldToFocus('authors');
      setIsErrorModalOpen(true);
      return;
    }

    if (!formData.year || formData.year < 1900 || formData.year > new Date().getFullYear() + 1) {
      setErrorMessage("El año ingresado no es válido.");
      setFieldToFocus('year');
      setIsErrorModalOpen(true);
      return;
    }

    if (!formData.careerId) {
      setErrorMessage("Debe seleccionar una Carrera o PNF.");
      setFieldToFocus('careerId');
      setIsErrorModalOpen(true);
      return;
    }

    if (!formData.abstract.trim()) {
      setErrorMessage("El resumen o abstract es obligatorio.");
      setFieldToFocus('abstract');
      setIsErrorModalOpen(true);
      return;
    }

    if (!editingProject && !selectedFile && !formData.pdfUrl) {
      setErrorMessage("Debes seleccionar un archivo PDF o proporcionar un enlace para crear el proyecto.");
      setFieldToFocus('pdf');
      setIsErrorModalOpen(true);
      return;
    }

    if (selectedFile && selectedFile.size > MAX_CLOUD_PDF_SIZE) {
      setErrorMessage("El archivo es demasiado grande. El límite para almacenamiento permanente en Firebase es de 25MB (para archivos mayores usa un enlace de Google Drive).");
      setIsErrorModalOpen(true);
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setSubmissionStep('uploading');
    
    try {
      let pdfUrl = formData.pdfUrl;
      const previousCloudPdfUrl =
        editingProject && selectedFile && storageService.isCloudPdfUrl(editingProject.pdfUrl)
          ? editingProject.pdfUrl
          : '';
      
      if (selectedFile) {
        pdfUrl = await storageService.uploadProjectPdf(selectedFile, (progress) => {
          setUploadProgress(Math.round(progress));
        });
      }
      setSubmissionStep('saving');
      const data = {
        ...formData,
        pdfUrl,
        authors: typeof formData.authors === 'string' 
          ? formData.authors.split(',').map(a => a.trim()).filter(a => a !== '')
          : formData.authors
      };

      if (editingProject) {
        if (!canManageProject(editingProject)) {
          setErrorMessage("Solo puedes modificar los proyectos que tú mismo creaste.");
          setIsErrorModalOpen(true);
          return;
        }
        await projectService.update(editingProject.id, data);
        if (previousCloudPdfUrl && previousCloudPdfUrl !== pdfUrl) {
          storageService.deleteCloudPdf(previousCloudPdfUrl).catch(() => {});
        }
      } else {
        await projectService.add({
          ...data,
          uploadedBy: currentUid || 'anonymous',
          uploadedByName: profile?.fullName || profile?.email || 'Admin'
        });
      }
      
      setIsModalOpen(false);
      setSubmissionStep('idle');
      setIsSuccessModalOpen(true);
      await loadData();
    } catch (error: any) {
      setSubmissionStep('idle');
      console.error("Error al guardar el proyecto:", error);
      let errorMessageParsed = "Hubo un error al guardar los datos o el archivo.";
      
      if (error.message && error.message.startsWith('STORAGE_ERROR: ')) {
        errorMessageParsed = error.message.replace('STORAGE_ERROR: ', '');
      } else if (
        String(error?.message || '').includes('Quota exceeded') ||
        String(error?.message || '').includes('RESOURCE_EXHAUSTED')
      ) {
        errorMessageParsed =
          'Se alcanzó el límite diario gratuito de escrituras en Firebase Firestore. La cuota se restablece a medianoche (hora del Pacífico) o puedes ampliar tu plan en Firebase Console.';
      } else {
        try {
          // Try to parse the firestore error info if it's JSON
          const errorInfo = JSON.parse(error.message);
          if (errorInfo.error && (errorInfo.error.includes('Quota exceeded') || errorInfo.error.includes('RESOURCE_EXHAUSTED'))) {
            errorMessageParsed =
              'Se alcanzó el límite diario gratuito de escrituras en Firebase Firestore. La cuota se restablece a medianoche (hora del Pacífico).';
          } else if (errorInfo.error && errorInfo.error.includes('permission')) {
            errorMessageParsed = "No tienes permisos suficientes para realizar esta acción.";
          }
        } catch (e) {
          // Not a JSON error or other error
        }
      }
      
      setErrorMessage(errorMessageParsed);
      setIsErrorModalOpen(true);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = (project: Project) => {
    if (!canManageProject(project)) {
      setErrorMessage("Solo puedes eliminar los proyectos que tú mismo creaste.");
      setIsErrorModalOpen(true);
      return;
    }
    setProjectToDelete(project.id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!projectToDelete) return;
    
    const targetProject = projects.find((p) => p.id === projectToDelete);
    setLoading(true);
    setIsDeleteModalOpen(false);
    try {
      await projectService.delete(projectToDelete);
      if (targetProject?.pdfUrl && storageService.isCloudPdfUrl(targetProject.pdfUrl)) {
        storageService.deleteCloudPdf(targetProject.pdfUrl).catch(() => {});
      }
      await loadData();
    } catch (error) {
      console.error("Error al eliminar:", error);
      setErrorMessage("No tienes permisos para eliminar este proyecto.");
      setIsErrorModalOpen(true);
    } finally {
      setProjectToDelete(null);
      setLoading(false);
    }
  };

  const handleDownloadPDF = (p: Project) => {
    const doc = new jsPDF();
    const career = careers.find(c => c.id === p.careerId);
    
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
    const titleLines = doc.splitTextToSize(p.title || 'Sin Título', 170);
    doc.text(titleLines, 20, 45);
    
    // Content
    const startY = 45 + (titleLines.length * 7) + 15;
    doc.setFontSize(12);
    doc.setTextColor(55, 65, 81); // gray-700
    
    doc.setFont('helvetica', 'bold');
    doc.text("Autor(es):", 20, startY);
    doc.setFont('helvetica', 'normal');
    const authors = Array.isArray(p.authors) ? p.authors : [];
    doc.text(authors.join(', '), 60, startY);
    
    doc.setFont('helvetica', 'bold');
    doc.text("Año:", 20, startY + 10);
    doc.setFont('helvetica', 'normal');
    doc.text((p.year || '').toString(), 60, startY + 10);
    
    doc.setFont('helvetica', 'bold');
    doc.text("Carrera/PNF:", 20, startY + 20);
    doc.setFont('helvetica', 'normal');
    doc.text(career?.name || 'N/A', 60, startY + 20);

    doc.setFont('helvetica', 'bold');
    doc.text("Nivel Académico:", 20, startY + 30);
    doc.setFont('helvetica', 'normal');
    doc.text(p.academicLevel || 'N/A', 60, startY + 30);

    doc.setFont('helvetica', 'bold');
    doc.text("Procedencia:", 20, startY + 40);
    doc.setFont('helvetica', 'normal');
    doc.text(p.provenance || 'N/A', 60, startY + 40);
    
    doc.setFont('helvetica', 'bold');
    doc.text("Tipo:", 20, startY + 50);
    doc.setFont('helvetica', 'normal');
    doc.text(p.type || 'Proyecto', 60, startY + 50);

    doc.setFont('helvetica', 'bold');
    doc.text("Registrado por:", 20, startY + 60);
    doc.setFont('helvetica', 'normal');
    
    let dateStr = 'N/A';
    try {
      const date = p.createdAt?.toDate ? p.createdAt.toDate() : new Date(p.createdAt);
      dateStr = isNaN(date.getTime()) ? 'N/A' : date.toLocaleString();
    } catch(e) {}

    doc.text(`${p.uploadedByName || 'Desconocido'} el ${dateStr}`, 60, startY + 60);
    
    doc.setFont('helvetica', 'bold');
    doc.text("Resumen:", 20, startY + 75);
    doc.setFont('helvetica', 'normal');
    const abstractLines = doc.splitTextToSize(p.abstract || '', 170);
    doc.text(abstractLines, 20, startY + 82);
    
    // Footer
    doc.setFontSize(10);
    doc.setTextColor(156, 163, 175);
    doc.text(`Generado el ${new Date().toLocaleDateString()}`, 105, 280, { align: 'center' });
    
    doc.save(`Proyecto_${p.year}_${p.title.substring(0, 20)}.pdf`);
  };

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
  };

  const openMissingPdfModal = (p: Project, expectedFilename: string) => {
    setMissingPdfProject(p);
    setMissingPdfExpectedName(expectedFilename);
    setQuickPdfFile(null);
    setQuickPdfLink('');
    setQuickPdfUploading(false);
    setQuickPdfProgress(0);
    setQuickPdfStatus('');
    setQuickPdfError('');
  };

  const closeMissingPdfModal = () => {
    if (quickPdfUploading) return;
    setMissingPdfProject(null);
    setMissingPdfExpectedName('');
    setQuickPdfFile(null);
    setQuickPdfLink('');
    setQuickPdfProgress(0);
    setQuickPdfStatus('');
    setQuickPdfError('');
  };

  const handleQuickAttachPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!missingPdfProject) return;

    const trimmedLink = quickPdfLink.trim();
    if (!quickPdfFile && !trimmedLink) {
      setQuickPdfError('Selecciona el archivo PDF completo o ingresa un enlace externo válido (https://...).');
      return;
    }

    if (trimmedLink && !quickPdfFile && !/^https?:\/\//i.test(trimmedLink)) {
      setQuickPdfError('El enlace externo debe comenzar con http:// o https://');
      return;
    }

    if (quickPdfFile && quickPdfFile.size > MAX_CLOUD_PDF_SIZE) {
      setQuickPdfError('El archivo supera el límite de 25 MB. Para archivos más grandes, usa un enlace de Google Drive.');
      return;
    }

    setQuickPdfUploading(true);
    setQuickPdfProgress(0);
    setQuickPdfStatus('Preparando archivo PDF...');
    setQuickPdfError('');

    try {
      let newPdfUrl = trimmedLink;
      if (quickPdfFile) {
        const extraCacheKeys = [
          `project:${missingPdfProject.id}`,
          missingPdfProject.pdfUrl || '',
        ].filter(Boolean);

        newPdfUrl = await storageService.uploadProjectPdf(
          quickPdfFile,
          (pct, statusText) => {
            setQuickPdfProgress(Math.round(pct));
            if (statusText) setQuickPdfStatus(statusText);
          },
          extraCacheKeys
        );
      }

      setQuickPdfStatus('Actualizando enlace del proyecto en Firebase...');
      // Proteger contra bloqueos si la cuota diaria gratuita de escrituras en Firestore está agotada (HTTP 429)
      let firestoreSyncWarning = '';
      try {
        await Promise.race([
          projectService.update(missingPdfProject.id, { pdfUrl: newPdfUrl }),
          new Promise<never>((_, reject) =>
            window.setTimeout(() => reject(new Error('FIRESTORE_QUOTA_TIMEOUT')), 8000)
          ),
        ]);
      } catch (syncErr: any) {
        const syncMsg = String(syncErr?.message || '');
        if (
          syncMsg.includes('FIRESTORE_QUOTA_TIMEOUT') ||
          syncMsg.includes('Quota exceeded') ||
          syncMsg.includes('RESOURCE_EXHAUSTED')
        ) {
          firestoreSyncWarning =
            'El archivo PDF completo se guardó y descargó correctamente, pero la cuota diaria gratuita de escrituras de Firebase Firestore está agotada hoy (se restablece a medianoche, hora del Pacífico).';
        } else {
          throw syncErr;
        }
      }

      const fileToDownload = quickPdfFile;
      const externalToOpen = !quickPdfFile ? newPdfUrl : '';

      setProjects((prev) =>
        prev.map((item) => (item.id === missingPdfProject.id ? { ...item, pdfUrl: newPdfUrl } : item))
      );

      setQuickPdfUploading(false);
      setMissingPdfProject(null);
      setQuickPdfFile(null);
      setQuickPdfLink('');
      setQuickPdfProgress(0);
      setQuickPdfStatus('');

      if (fileToDownload) {
        triggerBlobDownload(fileToDownload, fileToDownload.name);
      } else if (externalToOpen) {
        const link = document.createElement('a');
        link.href = externalToOpen;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      if (firestoreSyncWarning) {
        setErrorMessage(firestoreSyncWarning);
        setIsErrorModalOpen(true);
      }
    } catch (err: any) {
      console.error('Error adjuntando PDF completo:', err);
      const rawMsg = err?.message || 'No se pudo guardar el archivo PDF completo.';
      setQuickPdfError(rawMsg.replace(/^STORAGE_ERROR:\s*/, ''));
    } finally {
      setQuickPdfUploading(false);
    }
  };

  const handleDownloadFullProject = async (p: Project) => {
    if (!p.id && !p.pdfUrl) return;
    setDownloadingId(p.id);
    try {
      const result = await storageService.downloadProjectPdf(p.pdfUrl, p.id);

      if (result.status === 'external') {
        const link = document.createElement('a');
        link.href = result.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }

      if (result.status === 'ok') {
        triggerBlobDownload(result.blob, result.filename);
        return;
      }

      // Nunca sustituir por el resumen: ofrecer adjuntar el PDF completo permanentemente en Firebase
      openMissingPdfModal(p, result.expectedFilename);
    } catch (error: any) {
      console.error('Error descargando proyecto completo:', error);
      setErrorMessage(
        error?.message?.replace(/^STORAGE_ERROR:\s*/, '') ||
          'No se pudo descargar el archivo PDF completo. Intenta nuevamente.'
      );
      setIsErrorModalOpen(true);
    } finally {
      setDownloadingId(null);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filters]);

  const filteredProjects = projects.filter(p => {
    const title = p.title || '';
    const authors = Array.isArray(p.authors) ? p.authors : [];
    
    const matchesSearch = title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         authors.some(a => a.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCareer = !filters.careerId || p.careerId === filters.careerId;
    const matchesProvenance = !filters.provenance || p.provenance === filters.provenance;
    const matchesYear = !filters.year || (p.year && p.year.toString() === filters.year);
    
    return matchesSearch && matchesCareer && matchesProvenance && matchesYear;
  });

  const totalPages = Math.ceil(filteredProjects.length / RECORDS_PER_PAGE);
  const paginatedProjects = filteredProjects.slice(
    (currentPage - 1) * RECORDS_PER_PAGE,
    currentPage * RECORDS_PER_PAGE
  );

  return (
    <div className="p-6">
      {/* Loading Overlay */}
      {(loading || authLoading) && !isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-[2px]">
          <div className="flex flex-col items-center">
            <Loader2 className="h-10 w-10 text-blue-600 animate-spin mb-4" />
            <p className="text-sm font-bold text-gray-600 animate-pulse">Cargando repositorio...</p>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            {isViewer ? 'Consulta de Proyectos' : 'Gestión de Proyectos'}
          </h2>
          <p className="text-sm text-gray-500 font-medium">
            {isViewer
              ? 'Explora, filtra y descarga todos los trabajos especiales y tesis del repositorio (solo lectura).'
              : 'Administra el catálogo de trabajos especiales y tesis.'}
          </p>
        </div>
        {canCreateProject && (
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={() => handleOpenModal()}
              className="flex-1 sm:flex-none flex items-center justify-center space-x-2 bg-blue-600 text-white px-4 sm:px-6 py-3 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 text-sm"
            >
              <Plus className="h-4 w-4" />
              <span className="whitespace-nowrap">Nuevo</span>
            </button>
          </div>
        )}
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 mb-6 space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative order-2 md:order-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Buscar título o autores..."
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            onClick={() => setFilters({ careerId: '', provenance: '', year: '' })}
            className="w-full md:w-auto px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-blue-600 transition-colors order-1 md:order-2 text-right md:text-left"
          >
            Limpiar Filtros
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <select
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-xs font-bold text-gray-600 appearance-none cursor-pointer"
              value={filters.careerId}
              onChange={(e) => setFilters({ ...filters, careerId: e.target.value })}
            >
              <option value="">TODAS LAS CARRERAS / PNF</option>
              {careers.sort((a, b) => a.name.localeCompare(b.name)).map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <select
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-xs font-bold text-gray-600 appearance-none cursor-pointer"
              value={filters.provenance}
              onChange={(e) => setFilters({ ...filters, provenance: e.target.value })}
            >
              <option value="">TODAS LAS SEDES (PROCEDENCIA)</option>
              {Object.values(Provenance).map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <select
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-xs font-bold text-gray-600 appearance-none cursor-pointer"
              value={filters.year}
              onChange={(e) => setFilters({ ...filters, year: e.target.value })}
            >
              <option value="">TODOS LOS AÑOS</option>
              {Array.from(new Set(projects.map(p => p.year)))
                .sort((a: number, b: number) => b - a)
                .map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
            </select>
          </div>
        </div>
        
        {filteredProjects.length !== projects.length && (
          <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest pt-2">
            Mostrando {filteredProjects.length} de {projects.length} proyectos encontrados
          </p>
        )}
      </div>

      {/* Projects List - Responsive Record List */}
      <div className="space-y-4">
        {filteredProjects.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-gray-100">
            <div className="bg-gray-50 h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="h-8 w-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 leading-tight">No se encontraron proyectos</h3>
            <p className="text-sm text-gray-500 font-medium mt-1">Intenta ajustar los filtros de búsqueda.</p>
          </div>
        ) : (
          paginatedProjects.map((p) => (
            <motion.div
              layout
              key={p.id}
              className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow group underline-offset-4"
            >
              <div className="p-5 sm:p-6">
                <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6">
                  {/* Info Section */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="bg-blue-50 text-blue-700 text-[10px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider">
                        {p.type}
                      </span>
                      <span className="bg-gray-50 text-gray-500 text-[10px] font-bold px-2 py-0.5 rounded-lg uppercase tracking-wider">
                        {p.year}
                      </span>
                      <span className="bg-indigo-50 text-indigo-600 text-[10px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider">
                        {p.academicLevel || 'TSU'}
                      </span>
                      <span className="bg-amber-50 text-amber-600 text-[10px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider">
                        {p.provenance}
                      </span>
                      {profile?.role === UserRole.EDITOR && canManageProject(p) && (
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider">
                          Creado por ti
                        </span>
                      )}
                    </div>
                    
                    <h4 className="text-base sm:text-lg font-extrabold text-gray-900 leading-tight mb-2 group-hover:text-blue-600 transition-colors">
                      {p.title}
                    </h4>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center gap-y-1 sm:gap-x-4 text-xs font-medium text-gray-500">
                      <div className="flex items-center space-x-1.5 min-w-0">
                        <Users className="h-3.5 w-3.5 flex-shrink-0 text-gray-400" />
                        <span className="truncate">{Array.isArray(p.authors) ? p.authors.join(', ') : 'Desconocido'}</span>
                      </div>
                      <div className="flex items-center space-x-1.5 flex-shrink-0">
                        <GraduationCap className="h-3.5 w-3.5 text-blue-500" />
                        <span className="font-bold text-blue-600">
                          {careers.find(c => c.id === p.careerId)?.name || 'Sin Carrera'}
                        </span>
                      </div>
                      {p.uploadedByName && (
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 flex-shrink-0 sm:border-l sm:border-gray-100 sm:pl-4">
                          <div className="flex items-center space-x-1">
                            <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-widest">Registrado por:</span>
                            <span className="font-bold text-gray-700">{p.uploadedByName}</span>
                          </div>
                          {p.createdAt && (
                            <div className="flex items-center space-x-1 text-gray-400">
                              <Clock className="h-3 w-3" />
                              <span className="text-[10px] font-medium">
                                {(() => {
                                  try {
                                    const date = p.createdAt.toDate ? p.createdAt.toDate() : new Date(p.createdAt);
                                    return isNaN(date.getTime()) ? 'N/A' : date.toLocaleString('es-VE');
                                  } catch (e) { return 'N/A'; }
                                })()}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions Section */}
                  <div className="flex items-center justify-between lg:justify-end gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-gray-50">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest lg:hidden">
                      Acciones
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadFullProject(p)}
                        disabled={downloadingId === p.id}
                        className="flex items-center space-x-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-sm disabled:opacity-60 disabled:cursor-wait"
                        title={`Descargar Proyecto Completo en PDF (ID: ${p.id})`}
                      >
                        {downloadingId === p.id ? (
                          <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
                        ) : (
                          <Download className="h-4 w-4 flex-shrink-0" />
                        )}
                        <span className="text-[11px] whitespace-nowrap">
                          {downloadingId === p.id ? 'Descargando...' : 'Proyecto Completo'}
                        </span>
                      </button>
                      <button
                        onClick={() => handleDownloadPDF(p)}
                        className="flex items-center space-x-2 px-4 py-2.5 bg-blue-50 text-blue-600 rounded-xl font-bold hover:bg-blue-100 mt-0 transition-all border border-blue-100 shadow-sm"
                        title="Descargar Resumen en PDF"
                      >
                        <Download className="h-4 w-4 flex-shrink-0" />
                        <span className="text-[11px] whitespace-nowrap">Resumen</span>
                      </button>
                      {isViewer && (
                        <Link
                          to={`/project/${p.id}`}
                          className="flex items-center space-x-2 px-4 py-2.5 bg-indigo-50 text-indigo-700 rounded-xl font-bold hover:bg-indigo-100 transition-all border border-indigo-100 shadow-sm"
                          title="Ver detalles completos del proyecto"
                        >
                          <Eye className="h-4 w-4 flex-shrink-0" />
                          <span className="text-[11px] whitespace-nowrap">Ver Detalles</span>
                        </Link>
                      )}
                      {canManageProject(p) && (
                        <>
                          <button
                            onClick={() => handleOpenModal(p)}
                            className="flex items-center space-x-2 px-4 py-2.5 bg-gray-50 text-gray-600 rounded-xl font-bold hover:bg-blue-50 hover:text-blue-600 transition-all border border-transparent hover:border-blue-100"
                          >
                            <Edit2 className="h-4 w-4" />
                            <span className="sm:hidden lg:inline">Editar</span>
                          </button>
                          <button
                            onClick={() => handleDelete(p)}
                            className="flex items-center space-x-2 px-4 py-2.5 bg-gray-50 text-gray-600 rounded-xl font-bold hover:bg-red-50 hover:text-red-600 transition-all border border-transparent hover:border-red-100"
                          >
                            <Trash2 className="h-4 w-4" />
                            <span className="sm:hidden lg:inline">Eliminar</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between bg-white px-6 py-4 rounded-3xl border border-gray-100 shadow-sm">
          <div className="hidden sm:flex items-center text-xs font-bold text-gray-400 uppercase tracking-widest">
            Mostrando <span className="mx-1 text-blue-600">{(currentPage - 1) * RECORDS_PER_PAGE + 1}</span> 
            a <span className="mx-1 text-blue-600">{Math.min(currentPage * RECORDS_PER_PAGE, filteredProjects.length)}</span> 
            de <span className="mx-1 text-blue-600">{filteredProjects.length}</span> registros
          </div>
          <div className="flex-1 sm:flex-none flex items-center justify-center sm:justify-end gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-2.5 rounded-xl border-2 border-gray-100 text-gray-400 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              title="Anterior"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            
            <div className="flex items-center gap-1 px-4">
              <span className="text-sm font-black text-blue-600">{currentPage}</span>
              <span className="text-xs font-bold text-gray-300">/</span>
              <span className="text-sm font-bold text-gray-400">{totalPages}</span>
            </div>

            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-2.5 rounded-xl border-2 border-gray-100 text-gray-400 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              title="Siguiente"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8"
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-4 bg-red-50 rounded-full">
                  <Trash2 className="h-8 w-8 text-red-600" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">¿Eliminar Proyecto?</h3>
                  <p className="text-sm text-gray-500 font-medium px-4">
                    Esta acción es <span className="text-red-600 font-bold">irreversible</span>. El proyecto se borrará permanentemente de la base de datos.
                  </p>
                </div>
                <div className="flex w-full gap-3 pt-4">
                  <button
                    onClick={() => setIsDeleteModalOpen(false)}
                    className="flex-1 px-6 py-3 bg-gray-50 text-gray-600 rounded-xl font-bold hover:bg-gray-100 transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={confirmDelete}
                    className="flex-1 px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-200"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Registration Success Modal */}
      <AnimatePresence>
        {isSuccessModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-10"
            >
              <div className="flex flex-col items-center text-center space-y-6">
                <div className="p-5 bg-green-50 rounded-full">
                  <Check className="h-12 w-12 text-green-600" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black text-gray-900 tracking-tight">Proyecto Registrado Exitosamente</h3>
                  <p className="text-sm text-gray-400 font-bold uppercase tracking-wider">
                    El registro y el archivo PDF se guardaron correctamente.
                  </p>
                </div>
                <div className="flex flex-col w-full gap-3 pt-4">
                  <button
                    onClick={handleResetForm}
                    className="w-full px-6 py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 flex items-center justify-center space-x-2"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Registrar otro proyecto</span>
                  </button>
                  <button
                    onClick={() => setIsSuccessModalOpen(false)}
                    className="w-full px-6 py-4 bg-gray-50 text-gray-500 rounded-2xl font-bold hover:bg-gray-100 transition-all flex items-center justify-center space-x-2 border border-transparent hover:border-gray-200"
                  >
                    <FileText className="h-4 w-4" />
                    <span>Volver al listado</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Error Modal */}
      <AnimatePresence>
        {isErrorModalOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 border border-red-50"
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-4 bg-red-50 rounded-full">
                  <AlertTriangle className="h-8 w-8 text-red-600" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">Atención</h3>
                  <p className="text-sm text-gray-500 font-medium px-4">
                    {errorMessage}
                  </p>
                </div>
                <div className="flex w-full pt-4">
                  <button
                    onClick={closeErrorModal}
                    className="flex-1 px-8 py-4 bg-red-600 text-white rounded-2xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-100 flex items-center justify-center"
                  >
                    <span>Entendido</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Attach Full PDF Modal (when a legacy project lacks its physical PDF in cloud storage) */}
      <AnimatePresence>
        {missingPdfProject && (
          <div className="fixed inset-0 z-[115] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-emerald-100"
            >
              <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-emerald-50/50">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="p-2.5 bg-emerald-100 rounded-xl flex-shrink-0">
                    <Upload className="h-5 w-5 text-emerald-700" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-gray-900 tracking-tight">
                      Proyecto Completo pendiente en la nube
                    </h3>
                    <p className="text-xs text-gray-500 font-medium truncate">
                      {missingPdfProject.title}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={quickPdfUploading}
                  onClick={closeMissingPdfModal}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-white transition-all disabled:opacity-50"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 font-medium leading-relaxed">
                  El archivo PDF completo (<span className="font-bold break-all">{missingPdfExpectedName}</span>) no está disponible actualmente en el servidor.
                  {canManageProject(missingPdfProject)
                    ? ' Súbelo aquí para descargarlo de inmediato, o pega un enlace de Google Drive para acceso permanente desde cualquier equipo.'
                    : ' Solicita a un administrador o editor que vuelva a cargar el archivo PDF completo.'}
                </div>

                {canManageProject(missingPdfProject) ? (
                  <form onSubmit={handleQuickAttachPdf} className="space-y-4">
                    <div>
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        id="quick-pdf-upload"
                        disabled={quickPdfUploading}
                        onChange={(e) => {
                          setQuickPdfFile(e.target.files?.[0] || null);
                          setQuickPdfError('');
                        }}
                        className="hidden"
                      />
                      <label
                        htmlFor="quick-pdf-upload"
                        className={`flex items-center justify-center space-x-3 w-full px-4 py-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${
                          quickPdfFile
                            ? 'border-emerald-500 bg-emerald-50'
                            : 'border-gray-200 bg-gray-50 hover:border-emerald-400 hover:bg-emerald-50/40'
                        }`}
                      >
                        {quickPdfFile ? (
                          <>
                            <Check className="h-6 w-6 text-emerald-600 flex-shrink-0" />
                            <div className="text-left min-w-0">
                              <p className="text-sm font-bold text-emerald-800 truncate max-w-[340px]">
                                {quickPdfFile.name}
                              </p>
                              <p className="text-[11px] text-emerald-600 font-semibold">
                                {(quickPdfFile.size / (1024 * 1024)).toFixed(2)} MB — Listo para subir y descargar
                              </p>
                            </div>
                          </>
                        ) : (
                          <>
                            <Upload className="h-6 w-6 text-gray-400 flex-shrink-0" />
                            <div className="text-left">
                              <p className="text-sm font-bold text-gray-700">
                                Seleccionar archivo PDF completo
                              </p>
                              <p className="text-[11px] text-gray-400 font-semibold">
                                Hasta 50 MB — Subida rápida al servidor y caché local
                              </p>
                            </div>
                          </>
                        )}
                      </label>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">
                        O pega un enlace externo (Google Drive / URL PDF)
                      </label>
                      <div className="relative">
                        <LinkIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          type="url"
                          disabled={quickPdfUploading}
                          placeholder="https://drive.google.com/file/..."
                          className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 text-sm font-medium"
                          value={quickPdfLink}
                          onChange={(e) => {
                            setQuickPdfLink(e.target.value);
                            setQuickPdfError('');
                          }}
                        />
                      </div>
                    </div>

                    {quickPdfError && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700">
                        {quickPdfError}
                      </div>
                    )}

                    {quickPdfUploading && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
                          <span className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {quickPdfStatus || 'Guardando PDF completo en Firebase...'}
                          </span>
                          <span>{quickPdfProgress}%</span>
                        </div>
                        <div className="w-full h-2 bg-emerald-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 transition-all duration-200"
                            style={{ width: `${quickPdfProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        disabled={quickPdfUploading}
                        onClick={closeMissingPdfModal}
                        className="px-5 py-3 bg-gray-100 text-gray-600 rounded-2xl font-bold hover:bg-gray-200 transition-all text-sm disabled:opacity-50"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={quickPdfUploading || (!quickPdfFile && !quickPdfLink.trim())}
                        className="flex-1 px-5 py-3 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 text-sm disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {quickPdfUploading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        <span>
                          {quickPdfUploading ? 'Guardando...' : 'Guardar en Nube y Descargar'}
                        </span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={closeMissingPdfModal}
                      className="flex-1 px-5 py-3 bg-gray-100 text-gray-700 rounded-2xl font-bold hover:bg-gray-200 transition-all text-sm"
                    >
                      Cerrar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = missingPdfProject;
                        closeMissingPdfModal();
                        handleDownloadPDF(target);
                      }}
                      className="flex-1 px-5 py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all text-sm"
                    >
                      Descargar Resumen
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden"
            >
              <div className="flex justify-between items-center px-6 sm:px-8 py-5 sm:py-6 border-b border-gray-100 bg-gray-50/50">
                <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 tracking-tight">
                  {editingProject ? 'Editar Proyecto' : 'Nuevo Proyecto'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6 max-h-[80vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Registrado por</label>
                    <input
                      readOnly
                      type="text"
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl font-bold text-gray-500 cursor-not-allowed text-xs"
                      value={profile?.fullName || profile?.email || 'Admin'}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Fecha de Registro</label>
                    <input
                      readOnly
                      type="text"
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl font-bold text-gray-500 cursor-not-allowed text-xs"
                      value={editingProject ? new Date(editingProject.createdAt).toLocaleString() : new Date().toLocaleString()}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Título del Proyecto</label>
                  <input
                    ref={titleRef}
                    required
                    type="text"
                    className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Dirección de Procedencia</label>
                  <select
                    required
                    className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none cursor-pointer"
                    value={formData.provenance}
                    onChange={(e) => setFormData({ ...formData, provenance: e.target.value as Provenance })}
                  >
                    {Object.values(Provenance).map(prov => (
                      <option key={prov} value={prov}>{prov}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Autores</label>
                    <input
                      ref={authorsRef}
                      required
                      type="text"
                      placeholder="Nombre Apellido, Nombre Apellido"
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium text-sm"
                      value={formData.authors}
                      onChange={(e) => setFormData({ ...formData, authors: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Año de Entrega</label>
                    <input
                      ref={yearRef}
                      required
                      type="number"
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium text-sm"
                      value={formData.year}
                      onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2 md:col-span-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">CARRERA / PNF</label>
                    {careers.length > 0 ? (
                      <select
                        ref={careerIdRef}
                        required
                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none cursor-pointer"
                        value={formData.careerId}
                        onChange={(e) => setFormData({ ...formData, careerId: e.target.value })}
                      >
                        <option value="">Seleccionar Carrera / PNF</option>
                        {(Array.from(new Map(careers.map(c => [c.name, c])).values()) as Career[])
                          .sort((a, b) => a.name.localeCompare(b.name))
                          .map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                      </select>
                    ) : (
                      <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
                        <p className="text-[10px] text-amber-700 font-bold mb-2">No hay Carreras registradas en el sistema.</p>
                        <button 
                          type="button"
                          onClick={async () => {
                            const INITIAL_CAREERS = [
                              "PNF Enfermería", "PNF Fisioterapia", "PNF Radioimagenología", 
                              "PNF Nutrición y Dietética", "PNF Fonoaudiología", "PNF Histocitotecnología", 
                              "PNF Instrumentación Biomédica", "PNF Informática", "PNF Construcción Civil", 
                              "PNF Geociencias", "PNF Minería", "PNF Administración", 
                              "PNF Contaduría Pública", "PNF Psicología Social", "PNF Turismo", 
                              "PNF Historia", "PNF Agroalimentación", "PNF Seguridad Alimentaria y Cultura Nutricional", 
                              "PNF Pedagogía Crítica", "PNF Ecología del Desarrollo Humano", 
                              "PNF Estudios Abiertos (Gestión para la Creación Intelectual)"
                            ];
                            for (const name of INITIAL_CAREERS) {
                              await careerService.add({ name, description: `Programa Nacional de Formación (UPTM)`, active: true });
                            }
                            loadData();
                          }}
                          className="text-[10px] bg-amber-200 hover:bg-amber-300 text-amber-900 px-3 py-1.5 rounded-lg font-black uppercase transition-all"
                        >
                          Cargar Listado de Carreras PNF
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Nivel Académico</label>
                    <select
                      required
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none cursor-pointer text-sm"
                      value={formData.academicLevel}
                      onChange={(e) => setFormData({ ...formData, academicLevel: e.target.value as AcademicLevel })}
                    >
                      {Object.values(AcademicLevel).map(level => (
                        <option key={level} value={level}>{level}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Tipo de Trabajo</label>
                    <select
                      required
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none cursor-pointer text-sm"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value as ProjectType })}
                    >
                      {Object.values(ProjectType).map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Resumen / Abstract</label>
                  <textarea
                    ref={abstractRef}
                    required
                    rows={4}
                    className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium resize-none"
                    value={formData.abstract}
                    onChange={(e) => setFormData({ ...formData, abstract: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Proyecto (Archivo PDF)</label>
                  <div className="relative group">
                    <input
                      ref={pdfRef}
                      type="file"
                      accept=".pdf"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="hidden"
                      id="pdf-upload"
                    />
                    <label 
                      htmlFor="pdf-upload"
                      className={`flex items-center justify-center space-x-3 w-full px-4 py-8 bg-gray-50 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${
                        selectedFile ? 'border-green-500 bg-green-50' : 'border-gray-200 group-hover:border-blue-400 group-hover:bg-blue-50'
                      }`}
                    >
                      {selectedFile ? (
                        <>
                          <Check className="h-6 w-6 text-green-600" />
                          <div className="text-left">
                            <p className="text-sm font-bold text-green-700 truncate max-w-[400px]">{selectedFile.name}</p>
                            <p className="text-[10px] text-green-600 font-bold uppercase tracking-wider">Archivo seleccionado</p>
                          </div>
                        </>
                      ) : (
                        <>
                          <Upload className="h-6 w-6 text-gray-400 group-hover:text-blue-500" />
                          <div className="text-left">
                            <p className="text-sm font-bold text-gray-600 group-hover:text-blue-700">Subir Proyecto Completo (PDF)</p>
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">PDF de hasta 50MB (para enlace permanente usa Google Drive abajo)</p>
                          </div>
                        </>
                      )}
                    </label>
                  </div>
                  {selectedFile && uploadProgress === 100 && (
                    <div className="flex items-center space-x-2 p-3 bg-green-50 rounded-xl border border-green-100 mt-2">
                      <Check className="h-4 w-4 text-green-600" />
                      <p className="text-[10px] text-green-700 font-bold uppercase tracking-widest">¡Archivo PDF completo guardado permanentemente en Firebase!</p>
                    </div>
                  )}
                  {editingProject && editingProject.pdfUrl && !selectedFile && (
                    <div className={`flex items-center space-x-2 p-3 rounded-xl border ${
                      storageService.isCloudPdfUrl(editingProject.pdfUrl) || /^https?:\/\//i.test(editingProject.pdfUrl)
                        ? 'bg-emerald-50 border-emerald-100'
                        : 'bg-amber-50 border-amber-200'
                    }`}>
                      <FileText className={`h-4 w-4 ${
                        storageService.isCloudPdfUrl(editingProject.pdfUrl) || /^https?:\/\//i.test(editingProject.pdfUrl)
                          ? 'text-emerald-600'
                          : 'text-amber-600'
                      }`} />
                      <p className={`text-[10px] font-bold ${
                        storageService.isCloudPdfUrl(editingProject.pdfUrl) || /^https?:\/\//i.test(editingProject.pdfUrl)
                          ? 'text-emerald-700'
                          : 'text-amber-800'
                      }`}>
                        {storageService.isCloudPdfUrl(editingProject.pdfUrl) || /^https?:\/\//i.test(editingProject.pdfUrl)
                          ? 'El proyecto ya tiene su PDF completo guardado en la nube. Selecciona otro archivo si deseas reemplazarlo.'
                          : 'Este proyecto apunta a un archivo local antiguo que ya no está en el servidor. Selecciona el PDF completo para guardarlo permanentemente en Firebase.'}
                      </p>
                    </div>
                  )}
                </div>

                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-gray-100"></span>
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase">
                    <span className="bg-white px-4 text-gray-300 font-bold tracking-widest">o proporciona un enlace</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Enlace Externo al PDF</label>
                  <div className="relative">
                    <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="https://drive.google.com/file/..."
                      className="w-full pl-11 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium text-sm"
                      value={/^https?:\/\//i.test(formData.pdfUrl) ? formData.pdfUrl : ''}
                      onChange={(e) => setFormData({ ...formData, pdfUrl: e.target.value })}
                    />
                  </div>
                </div>

                <div className="pt-6 flex flex-col sm:flex-row gap-3 sm:gap-4">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => setIsModalOpen(false)}
                    className="order-2 sm:order-1 flex-1 px-8 py-4 bg-white text-gray-600 rounded-2xl font-bold border-2 border-gray-100 hover:bg-gray-50 transition-all disabled:opacity-50 text-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="order-1 sm:order-2 flex-1 px-8 py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50 flex flex-col items-center justify-center min-h-[64px] text-sm"
                  >
                    {uploading ? (
                      <div className="w-full space-y-2">
                        <div className="flex items-center justify-center space-x-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>
                            {submissionStep === 'uploading' 
                              ? `Subiendo: ${uploadProgress}%` 
                              : 'Guardando datos...'}
                          </span>
                        </div>
                        <div className="w-full bg-blue-400/30 h-1 rounded-full overflow-hidden">
                          <motion.div 
                            className="bg-white h-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span>{editingProject ? 'Guardar Cambios' : 'Crear Proyecto'}</span>
                    )}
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
