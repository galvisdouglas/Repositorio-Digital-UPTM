import React, { useState, useEffect } from 'react';
import { careerService } from '../services/firestoreService';
import { Career } from '../types';
import { Plus, Edit2, Trash2, X, GraduationCap, CheckCircle2, AlertCircle, Sparkles, Loader2, Printer } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function AdminCareers() {
  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCareer, setEditingCareer] = useState<Career | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '', active: true });

  useEffect(() => {
    loadCareers();
  }, []);

  const loadCareers = async () => {
    setLoading(true);
    try {
      const data = await careerService.getAll();
      setCareers(data);
    } catch (err) {
      console.error('Error cargando carreras:', err);
      setFeedback({ type: 'error', message: 'No se pudieron cargar las carreras desde Firebase.' });
    } finally {
      setLoading(false);
    }
  };

  const handleCleanDuplicates = async () => {
    setCleaning(true);
    setFeedback(null);
    try {
      const result = await careerService.removeDuplicates();
      setFeedback({
        type: 'success',
        message: `Limpieza completada: se eliminaron ${result.removedCareers} carreras duplicadas en Firebase. Quedaron ${result.uniqueCareers} carreras únicas.`,
      });
      await loadCareers();
    } catch (err) {
      console.error('Error eliminando carreras duplicadas:', err);
      setFeedback({ type: 'error', message: 'Error al eliminar las carreras duplicadas en Firebase.' });
    } finally {
      setCleaning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const cleanName = formData.name.trim();
    if (!cleanName) return;

    const duplicate = careers.find(
      (c) =>
        c.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        (!editingCareer || c.id !== editingCareer.id)
    );
    if (duplicate) {
      setFeedback({ type: 'error', message: `Ya existe una carrera registrada con el nombre "${cleanName}".` });
      return;
    }

    try {
      if (editingCareer) {
        await careerService.update(editingCareer.id, { ...formData, name: cleanName });
        setFeedback({ type: 'success', message: 'Carrera actualizada correctamente.' });
      } else {
        await careerService.add({ ...formData, name: cleanName });
        setFeedback({ type: 'success', message: 'Nueva carrera creada correctamente.' });
      }
      setIsModalOpen(false);
      await loadCareers();
    } catch (err) {
      console.error('Error guardando carrera:', err);
      setFeedback({ type: 'error', message: 'No se pudo guardar la carrera.' });
    }
  };

  const handleOpenModal = (career?: Career) => {
    if (career) {
      setEditingCareer(career);
      setFormData({ name: career.name, description: career.description || '', active: career.active });
    } else {
      setEditingCareer(null);
      setFormData({ name: '', description: '', active: true });
    }
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    try {
      await careerService.delete(id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', message: 'Carrera eliminada correctamente.' });
      await loadCareers();
    } catch (err) {
      console.error('Error eliminando carrera:', err);
      setFeedback({ type: 'error', message: 'No se pudo eliminar la carrera.' });
    }
  };

  const displayedCareers = (
    Array.from(
      new Map(careers.map((c) => [c.name.trim().toLowerCase(), c])).values()
    ) as Career[]
  ).sort((a, b) => a.name.localeCompare(b.name));

  const duplicateCount = Math.max(0, careers.length - displayedCareers.length);

  const handlePrintPDF = () => {
    setFeedback(null);
    if (displayedCareers.length === 0) {
      setFeedback({ type: 'error', message: 'No hay PNF ni carreras registradas para exportar en PDF.' });
      return;
    }

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const generatedAt = new Date().toLocaleString('es-VE');
    const activeCount = displayedCareers.filter((c) => c.active).length;
    const inactiveCount = displayedCareers.length - activeCount;

    const drawHeader = () => {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14);
      pdf.setTextColor(17, 24, 39);
      pdf.text('Listado General de PNF y Carreras — UPTM Kleber Ramírez', pageWidth / 2, 16, {
        align: 'center',
      });

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(107, 114, 128);
      pdf.text(
        `Total: ${displayedCareers.length}   |   Activas: ${activeCount}   |   Inactivas: ${inactiveCount}   |   Generado el: ${generatedAt}`,
        pageWidth / 2,
        22.5,
        { align: 'center' }
      );
    };

    const tableRows = displayedCareers.map((c, idx) => [
      String(idx + 1),
      c.name || 'Sin nombre',
      c.description?.trim() || 'Sin descripción',
      c.active ? 'Activa' : 'Inactiva',
    ]);

    drawHeader();

    autoTable(pdf, {
      startY: 28,
      margin: { top: 28, right: 14, bottom: 18, left: 14 },
      showHead: 'everyPage',
      head: [['#', 'Nombre del PNF / Carrera', 'Descripción', 'Estado']],
      body: tableRows,
      theme: 'grid',
      styles: {
        fontSize: 8.5,
        cellPadding: 3,
        overflow: 'linebreak',
        valign: 'middle',
      },
      headStyles: {
        fillColor: [29, 78, 216],
        textColor: 255,
        fontSize: 9,
        fontStyle: 'bold',
        halign: 'center',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 68, fontStyle: 'bold' },
        2: { cellWidth: 80 },
        3: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
      },
      didDrawPage: (data) => {
        if (data.pageNumber > 1) {
          drawHeader();
        }
      },
    });

    const totalPagesCount = pdf.getNumberOfPages();
    for (let i = 1; i <= totalPagesCount; i++) {
      pdf.setPage(i);
      pdf.setDrawColor(229, 231, 235);
      pdf.line(14, pageHeight - 13, pageWidth - 14, pageHeight - 13);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(107, 114, 128);
      pdf.text('Repositorio Digital UPTM — Programas Nacionales de Formación (PNF)', 14, pageHeight - 8);
      pdf.text(`Página ${i} de ${totalPagesCount}`, pageWidth - 14, pageHeight - 8, {
        align: 'right',
      });
    }

    const filename = `listado_pnf_carreras_UPTM_${new Date().toISOString().split('T')[0]}.pdf`;
    pdf.save(filename);

    setFeedback({
      type: 'success',
      message: `PDF generado correctamente (${filename}) con ${displayedCareers.length} PNF / carreras.`,
    });
  };

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            PNF y Carreras ({displayedCareers.length})
          </h2>
          <p className="text-sm text-gray-500 font-medium">
            Gestiona los Programas Nacionales de Formación de la institución.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {duplicateCount > 0 && (
            <button
              type="button"
              disabled={cleaning}
              onClick={handleCleanDuplicates}
              className="flex items-center space-x-2 bg-amber-600 text-white px-5 py-3 rounded-2xl font-bold hover:bg-amber-700 transition-all shadow-lg shadow-amber-200 disabled:opacity-60 cursor-pointer"
            >
              {cleaning ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
              <span>{cleaning ? 'Limpiando...' : `Limpiar Duplicados (${duplicateCount})`}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 cursor-pointer"
          >
            <Plus className="h-5 w-5" />
            <span>Nueva Carrera</span>
          </button>
          <button
            type="button"
            onClick={handlePrintPDF}
            disabled={loading || displayedCareers.length === 0}
            className="flex items-center space-x-2 bg-white text-gray-700 border-2 border-gray-200 px-5 py-3 rounded-2xl font-bold hover:bg-gray-50 hover:border-blue-300 hover:text-blue-700 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title="Generar listado en PDF de todos los PNF y carreras"
          >
            <Printer className="h-5 w-5" />
            <span>Imprimir PDF</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-6 p-4 rounded-2xl flex items-center justify-between text-sm font-bold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          <span>{feedback.message}</span>
          <button type="button" onClick={() => setFeedback(null)} className="p-1 hover:opacity-70">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {duplicateCount > 0 && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs font-bold text-amber-800">
          Se detectaron {duplicateCount} registros repetidos en Firebase ({careers.length} totales para {displayedCareers.length} carreras únicas). Usa el botón <span className="underline">Limpiar Duplicados</span> para depurar la colección conservando las asociaciones de proyectos y usuarios.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayedCareers.map((c) => (
          <motion.div
            layout
            key={c.id}
            className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col h-full hover:shadow-md transition-shadow relative overflow-hidden"
          >
            <div className={`absolute top-0 left-0 w-full h-1 ${c.active ? 'bg-green-400' : 'bg-gray-200'}`} />
            
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-blue-50 rounded-2xl">
                <GraduationCap className="h-6 w-6 text-blue-600" />
              </div>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={() => handleOpenModal(c)}
                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-gray-50 rounded-xl transition-all"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                {confirmDeleteId === c.id ? (
                  <div className="inline-flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="px-2 py-1 bg-red-600 text-white text-[10px] font-bold rounded-lg"
                    >
                      Borrar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-lg"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(c.id)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-gray-50 rounded-xl transition-all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <h3 className="text-lg font-bold text-gray-900 mb-2 leading-tight">{c.name}</h3>
            <p className="text-sm text-gray-500 line-clamp-2 font-medium mb-auto">{c.description || 'Sin descripción.'}</p>

            <div className="mt-6 flex items-center gap-2">
              {c.active ? (
                <div className="flex items-center text-green-600 gap-1.5 text-xs font-bold bg-green-50 px-3 py-1.5 rounded-full">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Activa
                </div>
              ) : (
                <div className="flex items-center text-gray-400 gap-1.5 text-xs font-bold bg-gray-50 px-3 py-1.5 rounded-full">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Inactiva
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {careers.length === 0 && !loading && (
          <div className="col-span-full py-20 bg-white rounded-3xl border border-dashed border-gray-200 text-center">
            <h3 className="text-lg font-bold text-gray-900 mb-1">No hay carreras registradas</h3>
            <p className="text-sm text-gray-500">Comienza creando una nueva carrera o PNF.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">
                  {editingCareer ? 'Editar Carrera' : 'Nueva Carrera'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Nombre de la Carrera / PNF</label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium"
                    placeholder="Ej. PNF en Informática"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Descripción</label>
                  <textarea
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium resize-none"
                    placeholder="Descripción breve..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div className="flex items-center space-x-3 p-4 bg-gray-50 rounded-2xl border border-gray-100 transition-all">
                  <input
                    id="career-active"
                    type="checkbox"
                    className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    checked={formData.active}
                    onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  />
                  <label htmlFor="career-active" className="text-sm font-bold text-gray-700 cursor-pointer select-none">
                    Carrera Activa (Visible para los usuarios)
                  </label>
                </div>

                <div className="pt-6 flex gap-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-8 py-4 bg-white text-gray-600 rounded-2xl font-bold border-2 border-gray-100 hover:bg-gray-50 transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-8 py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
                  >
                    {editingCareer ? 'Guardar' : 'Crear'}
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
