import React, { useState, useEffect } from 'react';
import { logService, careerService, userService } from '../services/firestoreService';
import { UserLog, Career, UserProfile } from '../types';
import {
  History,
  Search,
  Calendar,
  User,
  Shield,
  MapPin,
  BookOpen,
  Clock,
  ChevronLeft,
  ChevronRight,
  Printer,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function AdminLogs() {
  const [logs, setLogs] = useState<UserLog[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const itemsPerPage = 10;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [logsData, careersData, usersData] = await Promise.all([
        logService.getAll(),
        careerService.getAll(),
        userService.getAll().catch(() => []),
      ]);
      setLogs(logsData);
      setCareers(careersData);
      setUsers(usersData);
    } finally {
      setLoading(false);
    }
  };

  const getDate = (timestamp: any): Date | null => {
    if (!timestamp) return null;
    if (typeof timestamp?.toDate === 'function') return timestamp.toDate();
    if (typeof timestamp === 'object' && (typeof timestamp.seconds === 'number' || typeof timestamp._seconds === 'number')) {
      const secs = typeof timestamp.seconds === 'number' ? timestamp.seconds : timestamp._seconds;
      const d = new Date(secs * 1000);
      return isNaN(d.getTime()) ? null : d;
    }
    const date = new Date(timestamp);
    return isNaN(date.getTime()) ? null : date;
  };

  const formatDateValue = (date: Date | null): string => {
    if (!date) return 'N/A';
    return date.toLocaleDateString('es-VE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const formatTimeValue = (date: Date | null): string => {
    if (!date) return 'N/A';
    return date.toLocaleTimeString('es-VE', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  const parseLocalDateBound = (dateStr: string, endOfDay: boolean): Date | null => {
    if (!dateStr) return null;
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    const [y, m, d] = parts;
    return endOfDay
      ? new Date(y, m - 1, d, 23, 59, 59, 999)
      : new Date(y, m - 1, d, 0, 0, 0, 0);
  };

  const formatDateInputDisplay = (dateStr: string): string => {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    if (!y || !m || !d) return dateStr;
    return `${d}/${m}/${y}`;
  };

  const normalizeText = (value: string): string =>
    value
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  const resolveCareerByValue = (raw?: string): Career | undefined => {
    const cleaned = (raw || '').trim();
    if (!cleaned || cleaned.toUpperCase() === 'N/A') return undefined;

    const byId = careers.find((c) => c.id === cleaned);
    if (byId) return byId;

    const normalizedRaw = normalizeText(cleaned);
    const byExactName = careers.find((c) => normalizeText(c.name) === normalizedRaw);
    if (byExactName) return byExactName;

    const slug = normalizedRaw
      .replace(/^pnf[\s-]+/, '')
      .replace(/[-_]+/g, ' ')
      .trim();
    if (slug.length >= 3) {
      const bySlug = careers.find((c) => {
        const normName = normalizeText(c.name);
        return normName.includes(slug) || slug.includes(normName);
      });
      if (bySlug) return bySlug;
    }

    return undefined;
  };

  const getMatchingUsers = (log: UserLog): UserProfile[] => {
    const matched: UserProfile[] = [];
    if (log.userId) {
      const byId = users.find((u) => u.id === log.userId);
      if (byId) matched.push(byId);
    }
    const emailLower = (log.email || '').trim().toLowerCase();
    if (emailLower) {
      for (const u of users) {
        if ((u.email || '').trim().toLowerCase() === emailLower && !matched.some((m) => m.id === u.id)) {
          matched.push(u);
        }
      }
    }
    return matched;
  };

  const resolveLogCareerName = (log: UserLog): string => {
    const direct = resolveCareerByValue(log.careerId);
    if (direct) return direct.name;

    const matchedUsers = getMatchingUsers(log);
    for (const u of matchedUsers) {
      const fromUser = resolveCareerByValue(u.careerId);
      if (fromUser) return fromUser.name;
    }

    const rawCareer = (log.careerId || '').trim();
    if (rawCareer && rawCareer.toUpperCase() !== 'N/A' && rawCareer.includes(' ')) {
      return rawCareer;
    }

    return 'N/A';
  };

  const resolveLogProvenance = (log: UserLog): string => {
    const rawProv = (log.provenance || '').trim();
    if (rawProv && rawProv.toUpperCase() !== 'N/A') return rawProv;

    const matchedUsers = getMatchingUsers(log);
    for (const u of matchedUsers) {
      const userProv = (u.provenance || '').trim();
      if (userProv && userProv.toUpperCase() !== 'N/A') return userProv;
    }

    return 'N/A';
  };

  const hasInvalidDateRange = Boolean(startDate && endDate && startDate > endDate);

  const filteredLogs = logs.filter((log) => {
    const lowerSearch = searchTerm.trim().toLowerCase();
    const resolvedCareer = resolveLogCareerName(log);
    const resolvedProvenance = resolveLogProvenance(log);
    const matchesSearch =
      !lowerSearch ||
      (log.fullName || '').toLowerCase().includes(lowerSearch) ||
      (log.email || '').toLowerCase().includes(lowerSearch) ||
      (log.role || '').toLowerCase().includes(lowerSearch) ||
      resolvedProvenance.toLowerCase().includes(lowerSearch) ||
      resolvedCareer.toLowerCase().includes(lowerSearch);

    if (!matchesSearch) return false;

    if (hasInvalidDateRange) return false;

    const logDate = getDate(log.timestamp);
    const startBound = parseLocalDateBound(startDate, false);
    const endBound = parseLocalDateBound(endDate, true);

    if (startBound && (!logDate || logDate.getTime() < startBound.getTime())) return false;
    if (endBound && (!logDate || logDate.getTime() > endBound.getTime())) return false;

    return true;
  });

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedLogs = filteredLogs.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, startDate, endDate]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setStartDate('');
    setEndDate('');
    setFeedback(null);
  };

  const handlePrintPDF = () => {
    setFeedback(null);

    if (hasInvalidDateRange) {
      setFeedback({
        type: 'error',
        message: 'La fecha "Desde" no puede ser posterior a la fecha "Hasta". Corrige el rango para imprimir el PDF.',
      });
      return;
    }

    if (filteredLogs.length === 0) {
      setFeedback({
        type: 'error',
        message: 'No hay registros de logs en el rango de fechas seleccionado para exportar en PDF.',
      });
      return;
    }

    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const generatedAt = new Date().toLocaleString('es-VE');

    const periodLabel =
      startDate && endDate
        ? `Período: ${formatDateInputDisplay(startDate)} al ${formatDateInputDisplay(endDate)}`
        : startDate
        ? `Desde: ${formatDateInputDisplay(startDate)}`
        : endDate
        ? `Hasta: ${formatDateInputDisplay(endDate)}`
        : 'Período: Todas las fechas';

    const drawHeader = () => {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(15);
      pdf.setTextColor(17, 24, 39);
      pdf.text('Listado de Logs de Usuarios — UPTM Kleber Ramírez', pageWidth / 2, 15, {
        align: 'center',
      });

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(107, 114, 128);
      pdf.text(
        `${periodLabel}   |   Total de registros: ${filteredLogs.length}   |   Generado el: ${generatedAt}`,
        pageWidth / 2,
        21.5,
        { align: 'center' }
      );
    };

    const tableRows = filteredLogs.map((log, idx) => {
      const date = getDate(log.timestamp);
      return [
        String(idx + 1),
        formatDateValue(date),
        formatTimeValue(date),
        log.fullName || 'Sin nombre',
        log.email || 'N/A',
        (log.role || 'viewer').toUpperCase(),
        resolveLogProvenance(log),
        resolveLogCareerName(log),
      ];
    });

    drawHeader();

    autoTable(pdf, {
      startY: 27,
      margin: { top: 27, right: 14, bottom: 18, left: 14 },
      showHead: 'everyPage',
      head: [
        [
          '#',
          'Fecha',
          'Hora',
          'Usuario',
          'Correo Electrónico',
          'Rol',
          'Procedencia / Sede',
          'Carrera (PNF)',
        ],
      ],
      body: tableRows,
      theme: 'grid',
      styles: {
        fontSize: 7.5,
        cellPadding: 2.5,
        overflow: 'linebreak',
        valign: 'middle',
      },
      headStyles: {
        fillColor: [29, 78, 216],
        textColor: 255,
        fontSize: 8,
        fontStyle: 'bold',
        halign: 'center',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 22, halign: 'center' },
        2: { cellWidth: 22, halign: 'center' },
        3: { cellWidth: 44 },
        4: { cellWidth: 52 },
        5: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
        6: { cellWidth: 52 },
        7: { cellWidth: 49 },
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
      pdf.text('Repositorio Digital UPTM — Logs de Acceso de Usuarios', 14, pageHeight - 8);
      pdf.text(`Página ${i} de ${totalPagesCount}`, pageWidth - 14, pageHeight - 8, {
        align: 'right',
      });
    }

    const fileRangeSuffix =
      startDate && endDate
        ? `${startDate}_a_${endDate}`
        : startDate
        ? `desde_${startDate}`
        : endDate
        ? `hasta_${endDate}`
        : new Date().toISOString().split('T')[0];

    const filename = `logs_usuarios_UPTM_${fileRangeSuffix}.pdf`;
    pdf.save(filename);

    setFeedback({
      type: 'success',
      message: `PDF generado correctamente (${filename}) con ${filteredLogs.length} registros en ${totalPagesCount} página${totalPagesCount === 1 ? '' : 's'}.`,
    });
  };

  const hasActiveFilters = Boolean(searchTerm || startDate || endDate);

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Logs de Usuarios</h1>
          <p className="text-gray-500 mt-1">Historial de ingresos al sistema</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-gray-100 px-3 py-2 rounded-xl border border-gray-200">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mr-2">Total Registros</span>
            <span className="text-sm font-black text-blue-600">{filteredLogs.length}</span>
          </div>
          <div className="bg-blue-50 p-3 rounded-2xl">
            <History className="h-6 w-6 text-blue-600" />
          </div>
        </div>
      </div>

      {hasInvalidDateRange && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-bold flex items-center space-x-2">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>La fecha inicial (Desde) no puede ser mayor que la fecha final (Hasta).</span>
        </div>
      )}

      {feedback && (
        <div
          className={`mb-6 p-4 rounded-2xl flex items-center justify-between gap-3 text-sm font-bold border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="flex items-center space-x-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-black uppercase tracking-wider hover:underline shrink-0 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 flex flex-col lg:flex-row lg:items-end gap-4">
        <div className="flex-1 w-full">
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">
            Buscar
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Buscar por nombre, email, rol o sede..."
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full lg:w-auto">
          <div>
            <label
              htmlFor="logs-start-date"
              className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1"
            >
              Desde
            </label>
            <input
              id="logs-start-date"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-semibold text-gray-700"
            />
          </div>

          <div>
            <label
              htmlFor="logs-end-date"
              className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1"
            >
              Hasta
            </label>
            <input
              id="logs-end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-semibold text-gray-700"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center space-x-1.5 px-4 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-gray-200 transition-all cursor-pointer"
              title="Limpiar filtros de búsqueda y fechas"
            >
              <X className="h-4 w-4" />
              <span>Limpiar</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadData}
            className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 cursor-pointer"
          >
            Actualizar
          </button>
          <button
            type="button"
            onClick={handlePrintPDF}
            disabled={loading || filteredLogs.length === 0 || hasInvalidDateRange}
            className="inline-flex items-center space-x-2 bg-white text-gray-700 border-2 border-gray-200 px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider hover:bg-gray-50 hover:border-blue-300 hover:text-blue-700 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title="Imprimir en PDF los registros filtrados"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir PDF</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Fecha</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Hora</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Usuario</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">Rol</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">Procedencia</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">Carrera</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-6 py-8"><div className="h-4 bg-gray-100 rounded w-full"></div></td>
                  </tr>
                ))
              ) : paginatedLogs.length > 0 ? (
                paginatedLogs.map((log) => {
                  const date = getDate(log.timestamp);
                  return (
                    <tr key={log.id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm font-bold text-gray-700">
                          <Calendar className="h-3.5 w-3.5 mr-1.5 text-blue-600 shrink-0" />
                          <span>{formatDateValue(date)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-xs font-bold text-gray-600">
                          <Clock className="h-3.5 w-3.5 mr-1.5 text-indigo-500 shrink-0" />
                          <span>{formatTimeValue(date)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mr-3 border border-white shadow-sm shrink-0">
                            <User className="h-5 w-5 text-gray-500" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-gray-800">{log.fullName}</span>
                            <span className="text-xs text-gray-400 font-medium">{log.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest border ${
                          log.role === 'admin'
                            ? 'bg-red-50 text-red-600 border-red-100'
                            : log.role === 'editor'
                            ? 'bg-blue-50 text-blue-600 border-blue-100'
                            : 'bg-gray-50 text-gray-600 border-gray-100'
                        }`}>
                          <Shield className="h-3 w-3 mr-1.5" />
                          {log.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center">
                          <MapPin className="h-3.5 w-3.5 text-gray-400 mr-2 shrink-0" />
                          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-tight max-w-[150px] truncate" title={resolveLogProvenance(log)}>
                            {resolveLogProvenance(log)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center">
                          <BookOpen className="h-3.5 w-3.5 text-gray-400 mr-2 shrink-0" />
                          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-tight max-w-[150px] truncate" title={resolveLogCareerName(log)}>
                            {resolveLogCareerName(log)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400 font-medium">
                    No se encontraron registros de logs para los filtros aplicados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && (
          <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Mostrando <span className="text-gray-900">{filteredLogs.length > 0 ? startIndex + 1 : 0}</span> a <span className="text-gray-900">{Math.min(startIndex + itemsPerPage, filteredLogs.length)}</span> de <span className="text-gray-900">{filteredLogs.length}</span> registros totales
            </p>
            {totalPages > 1 && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-xl border border-gray-200 bg-white text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed hover:text-blue-600 hover:border-blue-100 transition-all shadow-sm flex items-center"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  <span className="text-[9px] font-bold uppercase tracking-tighter mr-1">Anterior</span>
                </button>

                <div className="flex items-center space-x-1">
                  {Array.from({ length: totalPages })
                    .map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setCurrentPage(i + 1)}
                        className={`h-8 w-8 rounded-xl text-[10px] font-bold transition-all ${
                          currentPage === i + 1
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-100'
                            : 'bg-white text-gray-400 border border-gray-100 hover:bg-gray-50'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))
                    .slice(Math.max(0, currentPage - 3), Math.min(totalPages, currentPage + 2))}
                </div>

                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-xl border border-gray-200 bg-white text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed hover:text-blue-600 hover:border-blue-100 transition-all shadow-sm flex items-center"
                >
                  <span className="text-[9px] font-bold uppercase tracking-tighter ml-1">Siguiente</span>
                  <ChevronRight className="h-4 w-4 ml-1" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

