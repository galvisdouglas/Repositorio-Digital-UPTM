import React, { useState, useEffect, useRef } from 'react';
import { authorityService } from '../services/firestoreService';
import { storageService } from '../services/storageService';
import { useSettings } from '../contexts/SettingsContext';
import { Authority } from '../types';
import {
  Save,
  Upload,
  GraduationCap,
  Loader2,
  Globe,
  FileText,
  CheckCircle2,
  Image as ImageIcon,
  Award,
  IdCard,
  User,
  Briefcase,
  Edit2,
  Trash2,
  Plus,
  X,
  Search,
  AlertTriangle,
  Users,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const ACADEMIC_DEGREE_SUGGESTIONS = [
  'Dr.',
  'Dra.',
  'PhD.',
  'MSc.',
  'Mgtr.',
  'Esp.',
  'Ing.',
  'Lcdo.',
  'Lcda.',
  'Prof.',
  'TSU',
];

const POSITION_SUGGESTIONS = [
  'Rector',
  'Rectora',
  'Vicerrector Académico',
  'Vicerrectora Académica',
  'Vicerrector Territorial',
  'Vicerrectora Territorial',
  'Secretario General',
  'Secretaria General',
  'Director de Investigación y Postgrado',
  'Coordinador de Biblioteca y Repositorio',
];

export default function AdminSettings() {
  const { settings, updateSettings } = useSettings();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    logoUrl: '',
  });

  // Authorities state
  const [authorities, setAuthorities] = useState<Authority[]>([]);
  const [loadingAuthorities, setLoadingAuthorities] = useState(true);
  const [savingAuthority, setSavingAuthority] = useState(false);
  const [editingAuthorityId, setEditingAuthorityId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [authoritySearch, setAuthoritySearch] = useState('');
  const [authorityFeedback, setAuthorityFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [authorityForm, setAuthorityForm] = useState({
    gradoAcademico: '',
    cedula: '',
    nombres: '',
    cargo: '',
  });
  const authorityFormRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (settings) {
      setFormData({
        title: settings.title,
        subtitle: settings.subtitle,
        logoUrl: settings.logoUrl || '',
      });
    }
  }, [settings]);

  useEffect(() => {
    loadAuthorities();
  }, []);

  const loadAuthorities = async () => {
    setLoadingAuthorities(true);
    try {
      const data = await authorityService.getAll();
      setAuthorities(data);
    } catch (error) {
      console.error('Error cargando autoridades:', error);
      setAuthorityFeedback({
        type: 'error',
        message: 'No se pudo cargar el listado de autoridades desde Firebase.',
      });
    } finally {
      setLoadingAuthorities(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSettingsError(null);

    if (file.size > 2 * 1024 * 1024) {
      setSettingsError('El logo es demasiado pesado. El límite permitido es de 2MB.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setLocalPreview(objectUrl);

    setUploading(true);
    try {
      const url = await storageService.uploadFile(file, 'branding');
      setFormData((prev) => ({ ...prev, logoUrl: url }));
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      const message = error?.message?.includes('STORAGE_ERROR')
        ? error.message.replace('STORAGE_ERROR: ', '')
        : 'Error inesperado al subir el logo.';
      setSettingsError(message);
      setLocalPreview(null);
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSettingsError(null);
    try {
      await updateSettings(formData);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      setSettingsError('Error al guardar las configuraciones del sistema.');
    } finally {
      setLoading(false);
    }
  };

  const resetAuthorityForm = () => {
    setEditingAuthorityId(null);
    setAuthorityForm({
      gradoAcademico: '',
      cedula: '',
      nombres: '',
      cargo: '',
    });
  };

  const handleAuthoritySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthorityFeedback(null);

    const gradoAcademico = authorityForm.gradoAcademico.trim();
    const cedula = authorityForm.cedula.trim();
    const nombres = authorityForm.nombres.trim();
    const cargo = authorityForm.cargo.trim();

    if (!gradoAcademico || !cedula || !nombres || !cargo) {
      setAuthorityFeedback({
        type: 'error',
        message: 'Todos los campos (Grado Académico, Cédula, Nombres y Cargo) son obligatorios.',
      });
      return;
    }

    if (cedula.length < 3 || cedula.length > 30) {
      setAuthorityFeedback({
        type: 'error',
        message: 'La cédula debe tener entre 3 y 30 caracteres.',
      });
      return;
    }

    const normalizedCedula = cedula.toLowerCase();
    const duplicateCedula = authorities.find(
      (a) =>
        a.cedula.trim().toLowerCase() === normalizedCedula &&
        (!editingAuthorityId || a.id !== editingAuthorityId)
    );
    if (duplicateCedula) {
      setAuthorityFeedback({
        type: 'error',
        message: `Ya existe una autoridad registrada con la cédula "${cedula}" (${duplicateCedula.nombres}).`,
      });
      return;
    }

    setSavingAuthority(true);
    try {
      if (editingAuthorityId) {
        await authorityService.update(editingAuthorityId, {
          gradoAcademico,
          cedula,
          nombres,
          cargo,
        });
        setAuthorityFeedback({
          type: 'success',
          message: `Autoridad "${gradoAcademico} ${nombres}" actualizada correctamente.`,
        });
      } else {
        await authorityService.add({
          gradoAcademico,
          cedula,
          nombres,
          cargo,
        });
        setAuthorityFeedback({
          type: 'success',
          message: `Autoridad "${gradoAcademico} ${nombres}" registrada correctamente en la base de datos.`,
        });
      }
      resetAuthorityForm();
      await loadAuthorities();
    } catch (error) {
      console.error('Error guardando autoridad:', error);
      setAuthorityFeedback({
        type: 'error',
        message: 'No se pudo guardar la autoridad. Verifica tu conexión y permisos de administrador.',
      });
    } finally {
      setSavingAuthority(false);
    }
  };

  const handleEditAuthority = (authority: Authority) => {
    setAuthorityFeedback(null);
    setConfirmDeleteId(null);
    setEditingAuthorityId(authority.id);
    setAuthorityForm({
      gradoAcademico: authority.gradoAcademico,
      cedula: authority.cedula,
      nombres: authority.nombres,
      cargo: authority.cargo,
    });
    authorityFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleDeleteAuthority = async (id: string) => {
    setAuthorityFeedback(null);
    try {
      await authorityService.delete(id);
      if (editingAuthorityId === id) {
        resetAuthorityForm();
      }
      setConfirmDeleteId(null);
      setAuthorityFeedback({
        type: 'success',
        message: 'Autoridad eliminada correctamente.',
      });
      await loadAuthorities();
    } catch (error) {
      console.error('Error eliminando autoridad:', error);
      setAuthorityFeedback({
        type: 'error',
        message: 'No se pudo eliminar el registro de autoridad.',
      });
    }
  };

  const filteredAuthorities = authorities.filter((a) => {
    const q = authoritySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      a.gradoAcademico.toLowerCase().includes(q) ||
      a.cedula.toLowerCase().includes(q) ||
      a.nombres.toLowerCase().includes(q) ||
      a.cargo.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-10">
      <div className="mb-2">
        <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">Configuración del Sistema</h2>
        <p className="text-sm text-gray-500 font-medium">
          Gestiona las autoridades institucionales y personaliza la identidad visual y textos generales del repositorio.
        </p>
      </div>

      {/* Institutional Authorities Section */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">
                Autoridades Institucionales ({authorities.length})
              </h3>
              <p className="text-sm text-gray-500 font-medium">
                Registra, modifica, elimina y consulta las autoridades en la tabla <span className="font-bold text-gray-700">autoridades</span>.
              </p>
            </div>
          </div>
        </div>

        {authorityFeedback && (
          <div
            className={`p-4 rounded-2xl flex items-center justify-between gap-3 text-sm font-bold border ${
              authorityFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <div className="flex items-center space-x-2">
              {authorityFeedback.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5 shrink-0" />
              ) : (
                <AlertTriangle className="h-5 w-5 shrink-0" />
              )}
              <span>{authorityFeedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setAuthorityFeedback(null)}
              className="text-xs font-black uppercase tracking-wider hover:underline shrink-0 cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Register / Edit Authority Form */}
        <div
          ref={authorityFormRef}
          className={`bg-white rounded-3xl shadow-sm border p-6 sm:p-8 transition-all ${
            editingAuthorityId ? 'border-blue-300 ring-2 ring-blue-100' : 'border-gray-100'
          }`}
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="text-base font-extrabold text-gray-900">
                {editingAuthorityId ? 'Modificar Autoridad' : 'Registrar Nueva Autoridad'}
              </h4>
              <p className="text-xs text-gray-400 font-medium mt-0.5">
                {editingAuthorityId
                  ? 'Actualiza los datos de la autoridad seleccionada y guarda los cambios.'
                  : 'Completa los cuatro campos obligatorios para añadir una autoridad institucional.'}
              </p>
            </div>
            {editingAuthorityId && (
              <button
                type="button"
                onClick={resetAuthorityForm}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-gray-100 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-200 transition-all cursor-pointer"
              >
                <X className="h-4 w-4" />
                <span>Cancelar Edición</span>
              </button>
            )}
          </div>

          <form onSubmit={handleAuthoritySubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Grado Académico */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-grado"
                  className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1"
                >
                  Grado Académico <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Award className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="auth-grado"
                    list="grado-academico-list"
                    required
                    maxLength={100}
                    type="text"
                    placeholder="Ej: Dr., Dra., MSc., Ing., Lcdo."
                    value={authorityForm.gradoAcademico}
                    onChange={(e) =>
                      setAuthorityForm((prev) => ({ ...prev, gradoAcademico: e.target.value }))
                    }
                    className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-semibold text-gray-800"
                  />
                  <datalist id="grado-academico-list">
                    {ACADEMIC_DEGREE_SUGGESTIONS.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Cédula */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-cedula"
                  className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1"
                >
                  Cédula <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <IdCard className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="auth-cedula"
                    required
                    minLength={3}
                    maxLength={30}
                    type="text"
                    placeholder="Ej: V-12345678"
                    value={authorityForm.cedula}
                    onChange={(e) =>
                      setAuthorityForm((prev) => ({ ...prev, cedula: e.target.value }))
                    }
                    className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-semibold text-gray-800"
                  />
                </div>
              </div>

              {/* Nombres */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-nombres"
                  className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1"
                >
                  Nombres <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="auth-nombres"
                    required
                    maxLength={200}
                    type="text"
                    placeholder="Nombres y apellidos completos"
                    value={authorityForm.nombres}
                    onChange={(e) =>
                      setAuthorityForm((prev) => ({ ...prev, nombres: e.target.value }))
                    }
                    className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-semibold text-gray-800"
                  />
                </div>
              </div>

              {/* Cargo */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-cargo"
                  className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1"
                >
                  Cargo <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="auth-cargo"
                    list="cargo-autoridad-list"
                    required
                    maxLength={150}
                    type="text"
                    placeholder="Ej: Rector, Vicerrector Académico, Secretario"
                    value={authorityForm.cargo}
                    onChange={(e) =>
                      setAuthorityForm((prev) => ({ ...prev, cargo: e.target.value }))
                    }
                    className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all text-sm font-semibold text-gray-800"
                  />
                  <datalist id="cargo-autoridad-list">
                    {POSITION_SUGGESTIONS.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              {editingAuthorityId && (
                <button
                  type="button"
                  onClick={resetAuthorityForm}
                  disabled={savingAuthority}
                  className="px-6 py-3 bg-white text-gray-600 border-2 border-gray-100 rounded-2xl font-bold text-sm hover:bg-gray-50 transition-all cursor-pointer"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={savingAuthority}
                className="inline-flex items-center space-x-2 bg-blue-600 text-white px-7 py-3 rounded-2xl font-bold text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50 cursor-pointer"
              >
                {savingAuthority ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : editingAuthorityId ? (
                  <Save className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>
                  {savingAuthority
                    ? 'Guardando...'
                    : editingAuthorityId
                    ? 'Guardar Cambios'
                    : 'Registrar Autoridad'}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Authorities List Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h4 className="text-sm font-extrabold text-gray-900 uppercase tracking-wider">
              Listado de Autoridades Registradas
            </h4>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por nombre, cédula o cargo..."
                value={authoritySearch}
                onChange={(e) => setAuthoritySearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/60">
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    #
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    Grado Académico
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    Cédula
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    Nombres
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    Cargo
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loadingAuthorities ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={6} className="px-6 py-6">
                        <div className="h-4 bg-gray-100 rounded w-full" />
                      </td>
                    </tr>
                  ))
                ) : filteredAuthorities.length > 0 ? (
                  filteredAuthorities.map((authority, idx) => (
                    <tr
                      key={authority.id}
                      className={`hover:bg-blue-50/30 transition-colors ${
                        editingAuthorityId === authority.id ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <td className="px-6 py-4 text-xs font-bold text-gray-400">{idx + 1}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                          {authority.gradoAcademico}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-gray-700 whitespace-nowrap">
                        {authority.cedula}
                      </td>
                      <td className="px-6 py-4 text-sm font-extrabold text-gray-900">
                        {authority.nombres}
                      </td>
                      <td className="px-6 py-4 text-xs font-bold text-gray-600">
                        {authority.cargo}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center space-x-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditAuthority(authority)}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all cursor-pointer"
                            title="Modificar autoridad"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          {confirmDeleteId === authority.id ? (
                            <div className="inline-flex items-center space-x-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteAuthority(authority.id)}
                                className="px-2.5 py-1 bg-red-600 text-white text-[10px] font-bold rounded-lg hover:bg-red-700 cursor-pointer"
                              >
                                Borrar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-lg hover:bg-gray-200 cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(authority.id)}
                              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
                              title="Eliminar autoridad"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-400 text-sm font-medium">
                      {authoritySearch
                        ? 'No se encontraron autoridades que coincidan con la búsqueda.'
                        : 'Aún no hay autoridades registradas. Usa el formulario superior para agregar la primera.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Institutional Branding & General Settings Section */}
      <div className="pt-8 border-t border-gray-200/70 space-y-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
            <Globe className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">
              Identidad Visual y Textos Generales
            </h3>
            <p className="text-sm text-gray-500 font-medium">
              Personaliza el título, subtítulo y logo institucional del repositorio.
            </p>
          </div>
        </div>

        {settingsError && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold flex items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{settingsError}</span>
            </div>
            <button
              type="button"
              onClick={() => setSettingsError(null)}
              className="text-xs font-black uppercase tracking-wider hover:underline cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Preview Card */}
          <div className="md:col-span-1 space-y-6">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden sticky top-6">
              <div className="bg-blue-600 p-4 text-white">
                <h3 className="text-xs font-black uppercase tracking-widest text-blue-200">Previsualización</h3>
              </div>
              <div className="p-6">
                <div className="space-y-6">
                  <div className="flex flex-col items-center text-center space-y-4">
                    <div className="h-16 w-16 rounded-2xl bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden">
                      {localPreview || formData.logoUrl ? (
                        <img
                          src={localPreview || formData.logoUrl}
                          alt="Logo preview"
                          className="h-full w-full object-contain p-2"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <GraduationCap className="h-8 w-8 text-blue-600" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-lg font-extrabold text-gray-900 leading-tight">
                        {formData.title || 'Título del Sistema'}
                      </h4>
                      <p className="text-[10px] text-gray-400 font-medium line-clamp-2 px-4">
                        {formData.subtitle || 'Subtítulo o descripción breve del repositorio...'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-50">
                    <div className="flex items-center space-x-2 text-[10px] font-bold text-blue-600 uppercase tracking-widest mb-3">
                      <Globe className="h-3 w-3" />
                      <span>Vista en Navegador</span>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                      <div className="flex items-center space-x-2 h-4 mb-2">
                        <div className="w-2 h-2 rounded-full bg-red-300" />
                        <div className="w-2 h-2 rounded-full bg-yellow-300" />
                        <div className="w-2 h-2 rounded-full bg-green-300" />
                      </div>
                      <div className="h-2 w-3/4 bg-gray-200 rounded-full" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Settings Form */}
          <div className="md:col-span-2">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 gap-6">
                  {/* Title */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">
                      Título de la Página
                    </label>
                    <div className="relative">
                      <FileText className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                      <input
                        required
                        type="text"
                        className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all font-bold text-gray-900"
                        placeholder="Ej: Repositorio Digital UPTM"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Subtitle */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">
                      Subtítulo / Descripción
                    </label>
                    <textarea
                      required
                      rows={4}
                      className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all font-medium text-gray-600 resize-none text-sm"
                      placeholder="Describe brevemente el propósito del repositorio..."
                      value={formData.subtitle}
                      onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                    />
                  </div>

                  {/* Logo Upload */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">
                      Logo Institucional (PNG/JPG)
                    </label>
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="h-24 w-24 rounded-3xl bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {localPreview || formData.logoUrl ? (
                          <div className="relative group w-full h-full">
                            <img
                              src={localPreview || formData.logoUrl}
                              alt="Institution logo"
                              className="h-full w-full object-contain p-3"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <ImageIcon className="h-6 w-6 text-white" />
                            </div>
                          </div>
                        ) : (
                          <GraduationCap className="h-10 w-10 text-blue-600" />
                        )}
                      </div>
                      <div className="flex-1 w-full space-y-3">
                        <div className="flex gap-2">
                          <label className="flex-1 flex items-center justify-center space-x-2 px-6 py-4 bg-blue-50 text-blue-600 rounded-2xl font-bold cursor-pointer hover:bg-blue-100 transition-all border-2 border-dashed border-blue-200">
                            {uploading ? (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                              <Upload className="h-5 w-5" />
                            )}
                            <span>{uploading ? 'Subiendo...' : 'Seleccionar Logo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleLogoUpload}
                              className="hidden"
                              disabled={uploading}
                            />
                          </label>
                          {(localPreview || formData.logoUrl) && (
                            <button
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, logoUrl: '' }));
                                setLocalPreview(null);
                              }}
                              className="px-6 py-4 bg-red-50 text-red-600 rounded-2xl font-bold hover:bg-red-100 transition-all border-2 border-dashed border-red-200 cursor-pointer"
                              title="Eliminar logo y usar predeterminado"
                            >
                              Eliminar
                            </button>
                          )}
                        </div>
                        <p className="text-[10px] text-gray-400 font-medium text-center sm:text-left">
                          Se recomienda una imagen con fondo transparente. Si no se sube ninguna, se usará el ícono de birrete por defecto.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-6">
                  <button
                    type="submit"
                    disabled={loading || uploading}
                    className="w-full flex items-center justify-center space-x-3 bg-blue-600 text-white px-8 py-5 rounded-3xl font-black text-lg hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Save className="h-6 w-6" />}
                    <span>{loading ? 'Guardando cambios...' : 'Registrar Configuraciones'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Success Notification */}
      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-10 right-10 bg-green-600 text-white px-8 py-4 rounded-3xl shadow-2xl flex items-center space-x-3 z-50"
          >
            <CheckCircle2 className="h-6 w-6" />
            <span className="font-extrabold tracking-tight">Configuraciones actualizadas con éxito</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

