import React, { useState, useEffect, useMemo, useRef } from 'react';
import { userService, careerService } from '../services/firestoreService';
import { UserProfile, UserRole, Provenance, Career } from '../types';
import {
  Shield,
  Mail,
  Calendar,
  Edit2,
  Trash2,
  X,
  Search,
  UserCircle,
  Check,
  Loader2,
  MapPin,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  Printer,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';

export default function AdminUsers() {
  const { profile: currentUser, refreshProfile } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [isViewing, setIsViewing] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [validationAlert, setValidationAlert] = useState<{
    title: string;
    message: string;
    missingFields: string[];
    firstFieldKey?: string;
  } | null>(null);
  const [invalidFields, setInvalidFields] = useState<Set<string>>(new Set());
  const [showPassword, setShowPassword] = useState(false);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const provenanceRef = useRef<HTMLSelectElement>(null);
  const roleRef = useRef<HTMLSelectElement>(null);
  const careerIdRef = useRef<HTMLSelectElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<{
    email: string;
    fullName: string;
    role: UserRole | '';
    provenance: string;
    careerId: string;
    password: string;
  }>({
    email: '',
    fullName: '',
    role: '',
    provenance: '',
    careerId: '',
    password: '',
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadUsers();
    loadCareers();
  }, []);

  const loadCareers = async () => {
    try {
      const data = await careerService.getAll();
      setCareers(data);
    } catch (err) {
      console.error('Error loading careers:', err);
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await userService.getAll();
      const sortedData = [...data].sort((a, b) => {
        const isAAdmin = a.email === 'galvisdouglas@gmail.com';
        const isBAdmin = b.email === 'galvisdouglas@gmail.com';
        if (isAAdmin && !isBAdmin) return -1;
        if (!isAAdmin && isBAdmin) return 1;
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
      setUsers(sortedData);
    } catch (err) {
      console.error('Error cargando usuarios:', err);
      setFeedback({ type: 'error', message: 'No se pudieron cargar los usuarios desde Firebase.' });
    } finally {
      setLoading(false);
    }
  };

  const uniqueCareers = useMemo(() => {
    const byName = new Map<string, Career>();
    const sorted = [...careers].sort((a, b) => a.name.localeCompare(b.name));
    for (const c of sorted) {
      const key = c.name.trim().toLowerCase();
      if (key && !byName.has(key)) {
        byName.set(key, c);
      }
    }
    return Array.from(byName.values());
  }, [careers]);

  const resolveCareer = (careerId?: string): Career | undefined => {
    if (!careerId) return undefined;
    const direct = careers.find((c) => c.id === careerId);
    if (direct) return direct;
    const normalizedId = careerId.toLowerCase().replace(/^pnf-/, '').replace(/-/g, ' ');
    return uniqueCareers.find((c) =>
      c.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .includes(normalizedId)
    );
  };

  const resolveCanonicalCareerId = (careerId?: string): string => {
    if (!careerId) return '';
    const matched = resolveCareer(careerId);
    if (!matched) return careerId;
    const canonical = uniqueCareers.find(
      (c) => c.name.trim().toLowerCase() === matched.name.trim().toLowerCase()
    );
    return canonical ? canonical.id : matched.id;
  };

  const clearFieldError = (fieldKey: string) => {
    setInvalidFields((prev) => {
      if (!prev.has(fieldKey)) return prev;
      const next = new Set(prev);
      next.delete(fieldKey);
      return next;
    });
  };

  const focusFieldByKey = (key?: string) => {
    if (!key) return;
    setTimeout(() => {
      if (key === 'fullName') fullNameRef.current?.focus();
      else if (key === 'email') emailRef.current?.focus();
      else if (key === 'provenance') provenanceRef.current?.focus();
      else if (key === 'role') roleRef.current?.focus();
      else if (key === 'careerId') careerIdRef.current?.focus();
      else if (key === 'password') passwordRef.current?.focus();
    }, 50);
  };

  const handleOpenModal = (user: UserProfile | null = null, viewing = false) => {
    setModalError(null);
    setValidationAlert(null);
    setInvalidFields(new Set());
    setShowPassword(false);
    if (user) {
      setEditingUser(user);
      setFormData({
        email: user.email,
        fullName: user.fullName || '',
        role: user.role,
        provenance: user.provenance || '',
        careerId: resolveCanonicalCareerId(user.careerId),
        password: '',
      });
    } else {
      setEditingUser(null);
      setFormData({
        email: '',
        fullName: '',
        role: '',
        provenance: '',
        careerId: '',
        password: '',
      });
    }
    setIsViewing(viewing);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewing) return;

    setModalError(null);
    const cleanEmail = formData.email.trim().toLowerCase();
    const cleanName = formData.fullName.trim();
    const rawPassword = formData.password;

    if (!editingUser) {
      const missing: Array<{ key: string; label: string }> = [];
      if (!cleanName) missing.push({ key: 'fullName', label: 'Nombre Completo' });
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        missing.push({ key: 'email', label: 'Correo de Google (válido)' });
      }
      if (!formData.provenance) missing.push({ key: 'provenance', label: 'Procedencia / Sede' });
      if (!formData.role) missing.push({ key: 'role', label: 'Rol de Usuario' });
      if (!formData.careerId) {
        missing.push({ key: 'careerId', label: 'Programa Nacional de Formación (PNF)' });
      }
      if (!rawPassword || rawPassword.length < 6) {
        missing.push({ key: 'password', label: 'Clave de Acceso (mínimo 6 caracteres)' });
      }

      if (missing.length > 0) {
        setInvalidFields(new Set(missing.map((m) => m.key)));
        setValidationAlert({
          title: 'Campos Obligatorios Incompletos',
          message:
            'Para registrar un nuevo usuario todos los campos son obligatorios. Completa los siguientes datos:',
          missingFields: missing.map((m) => m.label),
          firstFieldKey: missing[0].key,
        });
        return;
      }

      const exists = users.some((u) => (u.email || '').trim().toLowerCase() === cleanEmail);
      if (exists) {
        setInvalidFields(new Set(['email']));
        setValidationAlert({
          title: 'Correo Ya Registrado',
          message: 'Ya existe un usuario registrado en el sistema con ese correo electrónico.',
          missingFields: ['Correo de Google'],
          firstFieldKey: 'email',
        });
        return;
      }
    } else {
      const missing: Array<{ key: string; label: string }> = [];
      if (!cleanName) missing.push({ key: 'fullName', label: 'Nombre Completo' });
      if (!formData.role) missing.push({ key: 'role', label: 'Rol de Usuario' });
      if (rawPassword && rawPassword.length < 6) {
        missing.push({ key: 'password', label: 'Nueva Clave de Acceso (mínimo 6 caracteres)' });
      }
      if (missing.length > 0) {
        setInvalidFields(new Set(missing.map((m) => m.key)));
        setValidationAlert({
          title: 'Revisa los Datos del Perfil',
          message: 'Corrige los siguientes campos antes de guardar los cambios:',
          missingFields: missing.map((m) => m.label),
          firstFieldKey: missing[0].key,
        });
        return;
      }
    }

    setInvalidFields(new Set());
    setSaving(true);
    setFeedback(null);
    try {
      const resolvedRole = (formData.role || UserRole.VIEWER) as UserRole;
      if (editingUser) {
        await userService.update(editingUser.id, {
          email: editingUser.email,
          fullName: cleanName,
          role: resolvedRole,
          provenance: formData.provenance,
          careerId: formData.careerId,
          ...(rawPassword ? { password: rawPassword } : {}),
        });
        if (editingUser.id === currentUser?.id || editingUser.email === currentUser?.email) {
          await refreshProfile();
        }
        setFeedback({
          type: 'success',
          message: rawPassword
            ? 'Perfil, carrera y clave actualizados correctamente en Firebase.'
            : 'Perfil y carrera actualizados correctamente en Firebase.',
        });
      } else {
        await userService.add({
          email: cleanEmail,
          fullName: cleanName,
          role: resolvedRole,
          provenance: formData.provenance,
          careerId: formData.careerId,
          password: rawPassword,
        });
        setFeedback({ type: 'success', message: 'Nuevo usuario y clave cifrada registrados correctamente en Firebase.' });
      }
      setIsModalOpen(false);
      await loadUsers();
    } catch (error: unknown) {
      console.error('Error saving user:', error);
      setModalError(
        error instanceof Error && !error.message.startsWith('{')
          ? error.message
          : 'No se pudo guardar el usuario. Verifica tus permisos de administrador en Firebase.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePrintPDF = () => {
    if (users.length === 0) {
      setFeedback({ type: 'error', message: 'No hay usuarios registrados para exportar en PDF.' });
      return;
    }

    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const generatedAt = new Date().toLocaleString('es-VE');

    const drawHeader = () => {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(15);
      pdf.setTextColor(17, 24, 39);
      pdf.text('Listado General de Usuarios del Sistema — UPTM Kleber Ramírez', pageWidth / 2, 16, {
        align: 'center',
      });

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(107, 114, 128);
      pdf.text(
        `Generado el: ${generatedAt}   |   Total de usuarios: ${users.length}`,
        pageWidth / 2,
        22,
        { align: 'center' }
      );
    };

    const tableRows = users.map((u, idx) => [
      String(idx + 1),
      u.id || 'N/A',
      u.fullName || 'Sin nombre',
      u.email || 'N/A',
      (u.role || UserRole.VIEWER).toUpperCase(),
      u.provenance || 'N/A',
      resolveCareer(u.careerId)?.name || 'N/A',
      u.createdAt ? new Date(u.createdAt).toLocaleDateString('es-VE') : 'N/A',
    ]);

    drawHeader();

    autoTable(pdf, {
      startY: 28,
      margin: { top: 28, right: 14, bottom: 18, left: 14 },
      showHead: 'everyPage',
      head: [
        [
          '#',
          'ID Usuario',
          'Nombre Completo',
          'Correo Electrónico',
          'Rol',
          'Procedencia / Sede',
          'Carrera (PNF)',
          'Registro',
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
        1: { cellWidth: 34 },
        2: { cellWidth: 42 },
        3: { cellWidth: 50 },
        4: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
        5: { cellWidth: 48 },
        6: { cellWidth: 45 },
        7: { cellWidth: 22, halign: 'center' },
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
      pdf.text(
        'Repositorio Digital UPTM — Reporte de Usuarios (sin claves de acceso)',
        14,
        pageHeight - 8
      );
      pdf.text(`Página ${i} de ${totalPagesCount}`, pageWidth - 14, pageHeight - 8, {
        align: 'right',
      });
    }

    const dateStamp = new Date().toISOString().slice(0, 10);
    pdf.save(`Listado_Usuarios_UPTM_${dateStamp}.pdf`);
    setFeedback({
      type: 'success',
      message: `Listado de ${users.length} usuarios exportado en PDF correctamente.`,
    });
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    try {
      await userService.delete(id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', message: 'Usuario eliminado correctamente.' });
      await loadUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
      setFeedback({ type: 'error', message: 'Error al eliminar el usuario.' });
    }
  };

  const filteredUsers = users.filter((u) => {
    const lowerSearch = searchTerm.toLowerCase();
    return (
      (u.email || '').toLowerCase().includes(lowerSearch) ||
      (u.fullName || '').toLowerCase().includes(lowerSearch) ||
      (u.id || '').toLowerCase().includes(lowerSearch)
    );
  });

  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            Gestión de Usuarios ({users.length})
          </h2>
          <p className="text-sm text-gray-500 font-medium">
            Registra nuevos usuarios o administra los roles (Admin, Editor o Viewer) en Firebase Firestore.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrintPDF}
            disabled={loading || users.length === 0}
            className="flex items-center space-x-2 bg-white text-gray-700 border-2 border-gray-200 px-5 py-3 rounded-2xl font-bold hover:bg-gray-50 hover:border-blue-300 hover:text-blue-700 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Printer className="h-5 w-5" />
            <span>Imprimir PDF</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenModal(null, false)}
            className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 cursor-pointer"
          >
            <Plus className="h-5 w-5" />
            <span>Nuevo Usuario</span>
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
          <div className="flex items-center space-x-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="p-1 hover:opacity-70">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row items-center gap-4">
        <div className="flex-1 relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5" />
          <input
            type="text"
            placeholder="Buscar por correo o nombre..."
            className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button
          onClick={loadUsers}
          className="px-6 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-gray-200 transition-all border border-gray-200 flex items-center space-x-2"
        >
          <Loader2 className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Usuario</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Email</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">Rol</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">Clave</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">Procedencia</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">Carrera</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">Registro</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={8} className="px-6 py-8">
                      <div className="h-4 bg-gray-100 rounded w-full"></div>
                    </td>
                  </tr>
                ))
              ) : paginatedUsers.length > 0 ? (
                paginatedUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-blue-50/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-sm ${
                            u.role === UserRole.ADMIN
                              ? 'bg-gradient-to-br from-indigo-600 to-indigo-700'
                              : u.role === UserRole.EDITOR
                              ? 'bg-gradient-to-br from-blue-600 to-blue-700'
                              : 'bg-gradient-to-br from-gray-400 to-gray-500'
                          }`}
                        >
                          {u.fullName ? u.fullName[0].toUpperCase() : (u.email[0] || 'U').toUpperCase()}
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center space-x-2">
                            <span className="text-sm font-extrabold text-gray-900">{u.fullName || 'Sin nombre'}</span>
                            {u.email === 'galvisdouglas@gmail.com' && (
                              <span className="bg-amber-100 text-amber-700 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-tighter shadow-sm border border-amber-200 whitespace-nowrap">
                                Principal
                              </span>
                            )}
                            {(currentUser?.id === u.id || currentUser?.email === u.email) && (
                              <span className="bg-green-100 text-green-700 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-tighter shadow-sm whitespace-nowrap">
                                Tú
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-gray-400 truncate max-w-[140px]">{u.id}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2 text-gray-500 text-sm font-medium">
                        <Mail className="h-3.5 w-3.5" />
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          u.role === UserRole.ADMIN
                            ? 'bg-indigo-100 text-indigo-700'
                            : u.role === UserRole.EDITOR
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {u.passwordHash ? (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Lock className="h-3 w-3" />
                          <span>Cifrada</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-500">
                          Solo Google
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-[10px] text-gray-500 font-bold uppercase tracking-tight">
                        {u.provenance || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-[10px] text-gray-500 font-bold uppercase tracking-tight max-w-[150px] truncate block mx-auto">
                        {resolveCareer(u.careerId)?.name || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex flex-col items-center">
                        <Calendar className="h-3.5 w-3.5 text-gray-400 mb-1" />
                        <span className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end items-center space-x-2">
                        <button
                          onClick={() => handleOpenModal(u, true)}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-white rounded-xl transition-all border border-transparent hover:border-blue-100"
                          title="Ver Detalles"
                        >
                          <Search className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleOpenModal(u)}
                          className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-white rounded-xl transition-all border border-transparent hover:border-indigo-100"
                          title="Editar Rol / Perfil"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        {u.id !== currentUser?.id && u.role !== UserRole.ADMIN && (
                          confirmDeleteId === u.id ? (
                            <div className="inline-flex items-center space-x-1">
                              <button
                                onClick={() => handleDelete(u.id)}
                                className="px-2 py-1 bg-red-600 text-white text-[10px] font-bold rounded-lg"
                              >
                                Borrar
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-lg"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteId(u.id)}
                              className="p-2 text-gray-400 hover:text-red-600 hover:bg-white rounded-xl transition-all border border-transparent hover:border-red-100"
                              title="Eliminar"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-400 font-medium">
                    No se encontraron usuarios.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
            <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Mostrando <span className="text-gray-900 font-black">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> a{' '}
              <span className="text-gray-900 font-black">
                {Math.min(currentPage * ITEMS_PER_PAGE, filteredUsers.length)}
              </span>{' '}
              de <span className="text-gray-900 font-black">{filteredUsers.length}</span> registros
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-[10px] font-black uppercase tracking-tighter hover:bg-gray-50 disabled:opacity-50"
              >
                Anterior
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-[10px] font-black uppercase tracking-tighter hover:bg-gray-50 disabled:opacity-50"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-black/50 backdrop-blur-md overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-[2rem] w-full max-w-2xl shadow-2xl relative my-auto max-h-[95vh] flex flex-col overflow-hidden"
            >
              <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/80">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-xl">
                    {editingUser ? (
                      <Edit2 className="h-5 w-5 text-blue-600" />
                    ) : (
                      <Plus className="h-5 w-5 text-blue-600" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-gray-900 tracking-tight leading-none">
                      {isViewing
                        ? 'Ficha de Usuario'
                        : editingUser
                        ? 'Modificar Rol y Perfil'
                        : 'Nuevo Usuario'}
                    </h3>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">
                      {editingUser
                        ? 'Cuenta autenticada con Google / Firebase Auth'
                        : 'Registrar perfil en Firebase Firestore'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 hover:bg-white hover:shadow-sm rounded-full transition-all"
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              <form id="userForm" onSubmit={handleSave} noValidate className="flex flex-col flex-1 min-h-0">
                <div className="flex-1 overflow-y-auto custom-scrollbar p-6 sm:p-8 space-y-6">
                  {!editingUser && !isViewing && (
                    <p className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-4 py-2.5 rounded-xl">
                      Todos los campos marcados con <span className="text-red-600 font-black">*</span> son obligatorios.
                    </p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">
                        Nombre Completo {!isViewing && <span className="text-red-500">*</span>}
                      </label>
                      <div className="relative group">
                        <UserCircle className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          ref={fullNameRef}
                          required
                          disabled={isViewing}
                          type="text"
                          placeholder="Nombre y Apellido"
                          className={`w-full pl-12 pr-4 py-3.5 border-none rounded-2xl focus:ring-2 transition-all font-bold text-gray-700 ${
                            invalidFields.has('fullName')
                              ? 'bg-red-50 ring-2 ring-red-400 focus:ring-red-500'
                              : 'bg-gray-50 focus:ring-blue-500'
                          }`}
                          value={formData.fullName}
                          onChange={(e) => {
                            clearFieldError('fullName');
                            setFormData((prev) => ({ ...prev, fullName: e.target.value }));
                          }}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">
                        Correo de Google {!editingUser && !isViewing && <span className="text-red-500">*</span>}
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          ref={emailRef}
                          required
                          disabled={isViewing || Boolean(editingUser)}
                          type="email"
                          placeholder="usuario@gmail.com"
                          className={`w-full pl-12 pr-4 py-3.5 border-none rounded-2xl font-bold transition-all ${
                            isViewing || Boolean(editingUser)
                              ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                              : invalidFields.has('email')
                              ? 'bg-red-50 text-gray-700 ring-2 ring-red-400 focus:ring-red-500'
                              : 'bg-gray-50 text-gray-700 focus:ring-2 focus:ring-blue-500'
                          }`}
                          value={formData.email}
                          onChange={(e) => {
                            clearFieldError('email');
                            setFormData((prev) => ({ ...prev, email: e.target.value }));
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">
                        Procedencia / Sede {!editingUser && !isViewing && <span className="text-red-500">*</span>}
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <select
                          ref={provenanceRef}
                          required={!editingUser}
                          disabled={isViewing}
                          className={`w-full pl-12 pr-10 py-3.5 border-none rounded-2xl focus:ring-2 transition-all font-bold text-gray-700 appearance-none ${
                            invalidFields.has('provenance')
                              ? 'bg-red-50 ring-2 ring-red-400 focus:ring-red-500'
                              : 'bg-gray-50 focus:ring-blue-500'
                          }`}
                          value={formData.provenance}
                          onChange={(e) => {
                            clearFieldError('provenance');
                            setFormData((prev) => ({ ...prev, provenance: e.target.value }));
                          }}
                        >
                          <option value="">Seleccione Sede</option>
                          {Object.values(Provenance).map((prov) => (
                            <option key={prov} value={prov}>
                              {prov}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">
                        Rol de Usuario {!isViewing && <span className="text-red-500">*</span>}
                      </label>
                      <div className="relative">
                        <Shield className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <select
                          ref={roleRef}
                          disabled={isViewing}
                          required
                          className={`w-full pl-12 pr-10 py-3.5 border-none rounded-2xl focus:ring-2 transition-all font-bold text-gray-700 appearance-none ${
                            invalidFields.has('role')
                              ? 'bg-red-50 ring-2 ring-red-400 focus:ring-red-500'
                              : 'bg-gray-50 focus:ring-blue-500'
                          }`}
                          value={formData.role}
                          onChange={(e) => {
                            clearFieldError('role');
                            setFormData((prev) => ({ ...prev, role: e.target.value as UserRole | '' }));
                          }}
                        >
                          {!editingUser && <option value="">Seleccione Rol</option>}
                          {Object.values(UserRole).map((role) => (
                            <option key={role} value={role}>
                              {role.toUpperCase()}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">
                      Programa Nacional de Formación (PNF){' '}
                      {!editingUser && !isViewing && <span className="text-red-500">*</span>}
                    </label>
                    <div className="relative">
                      <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                      <select
                        ref={careerIdRef}
                        required={!editingUser}
                        disabled={isViewing}
                        className={`w-full pl-12 pr-10 py-3.5 border-none rounded-2xl focus:ring-2 transition-all font-bold text-gray-700 appearance-none ${
                          invalidFields.has('careerId')
                            ? 'bg-red-50 ring-2 ring-red-400 focus:ring-red-500'
                            : 'bg-gray-50 focus:ring-blue-500'
                        }`}
                        value={formData.careerId}
                        onChange={(e) => {
                          clearFieldError('careerId');
                          setFormData((prev) => ({ ...prev, careerId: e.target.value }));
                        }}
                      >
                        <option value="">Seleccione PNF</option>
                        {uniqueCareers.map((career) => (
                          <option key={career.id} value={career.id}>
                            {career.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {!isViewing && (
                    <div
                      className={`rounded-2xl p-5 space-y-3 border ${
                        invalidFields.has('password')
                          ? 'bg-red-50/70 border-red-300'
                          : 'bg-gray-50 border-gray-100'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <KeyRound className="h-4 w-4 text-blue-600" />
                        <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest">
                          {editingUser ? 'Nueva Clave de Acceso (Opcional)' : 'Clave de Acceso'}{' '}
                          {!editingUser && <span className="text-red-500">*</span>}
                        </label>
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          ref={passwordRef}
                          required={!editingUser}
                          minLength={formData.password ? 6 : undefined}
                          maxLength={128}
                          autoComplete="new-password"
                          type={showPassword ? 'text' : 'password'}
                          placeholder={
                            editingUser
                              ? 'Dejar en blanco para mantener la clave actual'
                              : 'Mínimo 6 caracteres'
                          }
                          className={`w-full pl-11 pr-12 py-3.5 bg-white border rounded-xl focus:ring-2 transition-all font-bold text-gray-700 ${
                            invalidFields.has('password')
                              ? 'border-red-400 ring-2 ring-red-200 focus:ring-red-500 focus:border-red-500'
                              : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'
                          }`}
                          value={formData.password}
                          onChange={(e) => {
                            clearFieldError('password');
                            setFormData((prev) => ({ ...prev, password: e.target.value }));
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors"
                          title={showPassword ? 'Ocultar clave' : 'Mostrar clave'}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-gray-500 font-medium">
                        La clave se cifra automáticamente en el servidor antes de almacenarse en la tabla de usuarios de Firebase.
                      </p>
                    </div>
                  )}
                </div>

                {modalError && (
                  <div className="px-6 sm:px-8 pt-3 bg-white border-t border-red-100">
                    <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-center space-x-2 text-xs font-bold text-red-700">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>{modalError}</span>
                    </div>
                  </div>
                )}

                <div className="px-8 py-6 border-t border-gray-100 bg-gray-50/80 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-8 py-4 bg-white text-gray-500 rounded-2xl font-black text-xs uppercase tracking-widest border-2 border-gray-100 hover:bg-gray-100 transition-all"
                  >
                    Cerrar
                  </button>
                  {!isViewing && (
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex-1 px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50 flex items-center justify-center space-x-2"
                    >
                      {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
                      <span>{editingUser ? 'Guardar Cambios' : 'Crear Usuario'}</span>
                    </button>
                  )}
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {validationAlert && (
          <div
            role="alertdialog"
            aria-modal="true"
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 12 }}
              className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-red-100"
            >
              <div className="p-6 pb-4 flex items-start space-x-4">
                <div className="p-3 bg-red-100 rounded-2xl shrink-0">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
                <div className="flex-1">
                  <h4 className="text-base font-black text-gray-900 tracking-tight">
                    {validationAlert.title}
                  </h4>
                  <p className="text-xs text-gray-600 font-medium mt-1 leading-relaxed">
                    {validationAlert.message}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-5">
                <ul className="bg-red-50/80 border border-red-200 rounded-2xl p-4 space-y-1.5">
                  {validationAlert.missingFields.map((field) => (
                    <li key={field} className="text-xs font-bold text-red-700 flex items-center space-x-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                      <span>{field}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const targetKey = validationAlert.firstFieldKey;
                    setValidationAlert(null);
                    focusFieldByKey(targetKey);
                  }}
                  className="w-full sm:w-auto px-8 py-3 bg-red-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-red-700 transition-all shadow-md shadow-red-200 cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
