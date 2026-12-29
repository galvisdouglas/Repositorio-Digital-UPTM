import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  BookOpen, 
  GraduationCap, 
  Users, 
  FileText, 
  Database,
  HardDrive,
  ArrowLeft,
  History,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Settings,
  Download,
  Upload,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  BookMarked
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import { migrationService } from '../services/firestoreService';
import { downloadAdminUserManualDocx } from '../utils/userManualDocx';
import { downloadEditorUserManualDocx } from '../utils/editorManualDocx';
import { downloadViewerUserManualDocx } from '../utils/viewerManualDocx';
import { motion, AnimatePresence } from 'motion/react';

export default function AdminLayout() {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [downloadingManual, setDownloadingManual] = useState(false);
  const [restoreVersion, setRestoreVersion] = useState(0);
  const [pendingRestore, setPendingRestore] = useState<{
    filename: string;
    data: Record<string, unknown>;
    summary: string;
  } | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const role = profile?.role || 'viewer';
  const roleLabel = role === 'admin' ? 'Admin' : role === 'editor' ? 'Editor' : 'Viewer';
  const isViewer = role === 'viewer';
  const isAdminRole = role === 'admin';

  const theme = isAdminRole
    ? {
        shellBg: 'bg-slate-50',
        mobileBar: 'bg-slate-900/95 border-slate-800',
        brandText: 'text-white',
        menuBtn: 'bg-slate-800 text-slate-200 hover:bg-slate-700',
        sidebarBg: 'bg-slate-900 border-slate-800',
        sidebarDesktopBg: 'bg-slate-900 border-slate-800',
        sidebarHeader: 'border-slate-800 bg-slate-950/50',
        closeBtn: 'text-slate-400 hover:text-white',
        avatar: 'bg-blue-600 shadow-blue-950/50',
        userName: 'text-white',
        roleText: 'text-blue-400',
        navActive: 'bg-blue-600 text-white shadow-blue-950/40',
        navInactive: 'text-slate-300 hover:bg-slate-800/80 hover:text-white',
        divider: 'border-slate-800',
        collapseBtn: 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:border-slate-500',
        backLink: 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:border-slate-700',
        mainBg: 'bg-slate-50',
      }
    : isViewer
    ? {
        shellBg: 'bg-pink-50',
        mobileBar: 'bg-pink-50/95 border-pink-200/70',
        brandText: 'text-pink-700',
        menuBtn: 'bg-pink-100 text-pink-700 hover:bg-pink-200',
        sidebarBg: 'bg-pink-50/95 border-pink-200/70',
        sidebarDesktopBg: 'bg-pink-50/90 border-pink-200/70',
        sidebarHeader: 'border-pink-200/60 bg-gradient-to-br from-pink-100/90 to-rose-50/40',
        closeBtn: 'text-pink-600/70 hover:text-pink-800',
        avatar: 'bg-pink-500 shadow-pink-200',
        userName: 'text-gray-900',
        roleText: 'text-pink-700/80',
        navActive: 'bg-pink-500 text-white shadow-pink-200',
        navInactive: 'text-pink-900/70 hover:bg-pink-100/80 hover:text-pink-800',
        divider: 'border-pink-200/60',
        collapseBtn: 'bg-white border-pink-200 text-pink-600 hover:text-pink-700 hover:border-pink-300',
        backLink: 'text-pink-800/70 hover:text-pink-800 hover:bg-pink-100/80 hover:border-pink-200',
        mainBg: 'bg-gradient-to-br from-pink-50 via-rose-50 to-pink-100/80',
      }
    : {
        shellBg: 'bg-green-50',
        mobileBar: 'bg-green-50/95 border-green-200/70',
        brandText: 'text-emerald-700',
        menuBtn: 'bg-green-100 text-emerald-700 hover:bg-green-200',
        sidebarBg: 'bg-green-50/95 border-green-200/70',
        sidebarDesktopBg: 'bg-green-50/90 border-green-200/70',
        sidebarHeader: 'border-green-200/60 bg-gradient-to-br from-green-100/90 to-emerald-50/40',
        closeBtn: 'text-emerald-600/70 hover:text-emerald-800',
        avatar: 'bg-emerald-600 shadow-emerald-200',
        userName: 'text-gray-900',
        roleText: 'text-emerald-700/80',
        navActive: 'bg-emerald-600 text-white shadow-emerald-200',
        navInactive: 'text-emerald-900/70 hover:bg-green-100/80 hover:text-emerald-800',
        divider: 'border-green-200/60',
        collapseBtn: 'bg-white border-green-200 text-emerald-600 hover:text-emerald-700 hover:border-emerald-300',
        backLink: 'text-emerald-800/70 hover:text-emerald-800 hover:bg-green-100/80 hover:border-green-200',
        mainBg: 'bg-gradient-to-br from-green-50 via-emerald-50 to-green-100/80',
      };

  const handleFullDatabaseBackup = async () => {
    if (backingUp) return;
    setBackingUp(true);
    setBackupFeedback(null);
    try {
      const backup = await migrationService.exportFullBackup();
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
      const filename = `UPTM_Respaldo_Completo_${stamp}.json`;

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setBackupFeedback({
        type: 'success',
        message: `Respaldo externo descargado (${filename}): ${backup.counts.proyectos} proyectos, ${backup.counts.carreras} carreras, ${backup.counts.users} usuarios, ${backup.counts.autoridades} autoridades y ${backup.counts.auditoria} registros de auditoría.`,
      });
      setIsMobileMenuOpen(false);
    } catch (err) {
      console.error('Error generando respaldo completo:', err);
      setBackupFeedback({
        type: 'error',
        message: 'No se pudo generar el respaldo completo de Firebase. Verifica tu conexión y permisos.',
      });
    } finally {
      setBackingUp(false);
    }
  };

  const handleSelectRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupFeedback(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('El archivo no contiene un JSON de respaldo válido.');
      }
      const carrerasCount = Array.isArray(parsed.carreras)
        ? parsed.carreras.length
        : Array.isArray(parsed.careers)
        ? parsed.careers.length
        : 0;
      const proyectosCount = Array.isArray(parsed.proyectos)
        ? parsed.proyectos.length
        : Array.isArray(parsed.projects)
        ? parsed.projects.length
        : 0;
      const usersCount = Array.isArray(parsed.users) ? parsed.users.length : 0;
      const logsCount = Array.isArray(parsed.auditoria) ? parsed.auditoria.length : 0;
      const authoritiesCount = Array.isArray(parsed.autoridades) ? parsed.autoridades.length : 0;

      if (carrerasCount === 0 && proyectosCount === 0 && usersCount === 0 && logsCount === 0 && authoritiesCount === 0) {
        setBackupFeedback({
          type: 'error',
          message: 'El archivo seleccionado no contiene registros reconocibles para restaurar.',
        });
        return;
      }

      setPendingRestore({
        filename: file.name,
        data: parsed,
        summary: `${proyectosCount} proyectos, ${carrerasCount} carreras, ${usersCount} usuarios, ${authoritiesCount} autoridades y ${logsCount} registros de auditoría`,
      });
      setIsMobileMenuOpen(false);
    } catch (err) {
      console.error('Error leyendo archivo de respaldo:', err);
      setBackupFeedback({
        type: 'error',
        message: 'No se pudo leer el archivo JSON. Asegúrate de seleccionar un respaldo generado por el sistema.',
      });
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore || restoring) return;
    setRestoring(true);
    setBackupFeedback(null);
    try {
      const report = await migrationService.importDatasetToFirestore(
        pendingRestore.data as Parameters<typeof migrationService.importDatasetToFirestore>[0]
      );
      setPendingRestore(null);
      setRestoreVersion((v) => v + 1);
      setBackupFeedback({
        type: 'success',
        message: `Restauración completada en Firebase: ${report.projectsImported} proyectos, ${report.careersImported} carreras, ${report.usersImported} usuarios, ${report.authoritiesImported} autoridades y ${report.logsImported} logs restaurados (${report.projectsSkipped + report.careersSkipped + report.usersSkipped + report.authoritiesSkipped} ya existían).`,
      });
    } catch (err) {
      console.error('Error restaurando base de datos:', err);
      setBackupFeedback({
        type: 'error',
        message:
          err instanceof Error && !err.message.startsWith('{')
            ? `Error al restaurar: ${err.message}`
            : 'No se pudo completar la restauración en Firebase. Verifica tus permisos de administrador.',
      });
    } finally {
      setRestoring(false);
    }
  };

  const handleDownloadUserManual = async () => {
    if (downloadingManual) return;
    setDownloadingManual(true);
    setBackupFeedback(null);
    try {
      if (role === 'editor') {
        await downloadEditorUserManualDocx();
      } else if (role === 'viewer') {
        await downloadViewerUserManualDocx();
      } else {
        await downloadAdminUserManualDocx();
      }
      setIsMobileMenuOpen(false);
    } catch (err) {
      console.error('Error generando manual de usuario en Word:', err);
      setBackupFeedback({
        type: 'error',
        message: 'No se pudo generar el Manual de Usuario en formato Word (.docx). Intenta nuevamente.',
      });
    } finally {
      setDownloadingManual(false);
    }
  };

  const navItems = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', exact: true, roles: ['admin', 'viewer'] },
    { to: '/admin/projects', icon: BookOpen, label: 'Proyectos', roles: ['admin', 'editor', 'viewer'] },
    { to: '/admin/careers', icon: GraduationCap, label: 'Carreras / PNF', roles: ['admin'] },
    { to: '/admin/users', icon: Users, label: 'Usuarios', roles: ['admin'] },
    { to: '/admin/reports', icon: FileText, label: 'Reportes', roles: ['admin', 'editor', 'viewer'] },
    { to: '/admin/database', icon: HardDrive, label: 'Base de Datos', roles: ['admin'] },
    { to: '/admin/logs', icon: History, label: 'Logs de Acceso', roles: ['admin'] },
    { to: '/admin/settings', icon: Settings, label: 'Configuraciones', roles: ['admin'] },
  ].filter(item => item.roles.includes(role));

  return (
    <div className={`flex h-screen ${theme.shellBg} overflow-hidden`}>
      {/* Mobile Header - Top Bar */}
      <div className={`lg:hidden fixed top-0 left-0 right-0 h-16 ${theme.mobileBar} backdrop-blur-md border-b flex items-center justify-between px-6 z-50`}>
        <div className={`flex items-center space-x-2 ${theme.brandText}`}>
          {settings?.logoUrl ? (
            <img src={settings.logoUrl} alt="Logo" className="h-8 w-auto object-contain" referrerPolicy="no-referrer" />
          ) : (
            <GraduationCap className="h-6 w-6" />
          )}
          <span className="font-extrabold text-lg tracking-tight truncate max-w-[150px]">
            {settings?.title?.split(' ').slice(0, 2).join(' ') || 'UPTM'}
          </span>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className={`p-2 rounded-xl transition-colors ${theme.menuBtn}`}
        >
          {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Mobile Sidebar Content */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={`fixed inset-y-0 left-0 w-72 ${theme.sidebarBg} backdrop-blur-md border-r z-[70] lg:hidden flex flex-col shadow-2xl`}
          >
            <div className={`p-8 border-b ${theme.sidebarHeader}`}>
              <div className="flex items-center justify-between mb-8">
                <div className={`flex items-center space-x-2 ${theme.brandText}`}>
                  {settings?.logoUrl ? (
                    <img src={settings.logoUrl} alt="Logo" className="h-10 w-auto object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <GraduationCap className="h-8 w-8" />
                  )}
                  <span className="font-extrabold text-xl tracking-tight">{roleLabel}</span>
                </div>
                <button 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`p-2 ${theme.closeBtn}`}
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              <div className="flex items-center space-x-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg ${theme.avatar}`}>
                  {profile?.email?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-black truncate ${theme.userName}`}>{profile?.fullName || roleLabel}</p>
                  <p className={`text-[10px] font-bold uppercase tracking-widest leading-none mt-1 ${theme.roleText}`}>{profile?.role}</p>
                </div>
              </div>
            </div>

            <nav className="flex-1 p-6 space-y-2 overflow-y-auto">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.exact}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center space-x-4 px-5 py-4 rounded-2xl text-sm font-bold transition-all ${
                      isActive
                        ? `${theme.navActive} shadow-xl`
                        : theme.navInactive
                    }`
                  }
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </NavLink>
              ))}

              {role === 'admin' && (
                <div className={`pt-3 mt-3 border-t ${theme.divider} space-y-2`}>
                  <button
                    type="button"
                    disabled={backingUp || restoring}
                    onClick={handleFullDatabaseBackup}
                    className="w-full flex items-center justify-center space-x-2 bg-blue-600 text-white px-5 py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-blue-500 transition-all shadow-lg shadow-blue-950/30 disabled:opacity-50 cursor-pointer"
                    title="Descargar respaldo completo de todas las colecciones en un archivo JSON restaurable"
                  >
                    {backingUp ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <Download className="h-4 w-4 shrink-0" />
                    )}
                    <span>{backingUp ? 'Generando...' : 'Respaldar BD'}</span>
                  </button>

                  <label
                    className={`w-full flex items-center justify-center space-x-2 bg-slate-800 text-amber-300 border border-amber-500/40 px-5 py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-slate-700/90 transition-all cursor-pointer ${
                      backingUp || restoring ? 'opacity-50 pointer-events-none' : ''
                    }`}
                    title="Cargar un archivo JSON de respaldo para restaurar la base de datos en Firebase"
                  >
                    {restoring ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <Upload className="h-4 w-4 shrink-0" />
                    )}
                    <span>{restoring ? 'Restaurando...' : 'Restaurar BD'}</span>
                    <input
                      type="file"
                      accept=".json"
                      className="hidden"
                      disabled={backingUp || restoring}
                      onChange={handleSelectRestoreFile}
                    />
                  </label>

                  <button
                    type="button"
                    disabled={downloadingManual}
                    onClick={handleDownloadUserManual}
                    className="w-full flex items-center justify-center space-x-2 bg-slate-800 text-sky-300 border border-sky-500/40 px-5 py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-slate-700/90 transition-all disabled:opacity-50 cursor-pointer"
                    title="Descargar Manual de Usuario del Panel de Administración en Word (.docx)"
                  >
                    {downloadingManual ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <BookMarked className="h-4 w-4 shrink-0" />
                    )}
                    <span>{downloadingManual ? 'Generando...' : 'Manual de Usuario'}</span>
                  </button>
                </div>
              )}

              {role === 'editor' && (
                <div className="pt-3 mt-3 border-t border-green-200/60">
                  <button
                    type="button"
                    disabled={downloadingManual}
                    onClick={handleDownloadUserManual}
                    className="w-full flex items-center justify-center space-x-2 bg-teal-700 text-white px-5 py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-teal-800 transition-all shadow-md shadow-teal-200 disabled:opacity-50 cursor-pointer"
                    title="Descargar Manual de Usuario del Panel del Editor en Word (.docx)"
                  >
                    {downloadingManual ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <BookMarked className="h-4 w-4 shrink-0" />
                    )}
                    <span>{downloadingManual ? 'Generando...' : 'Manual de Usuario'}</span>
                  </button>
                </div>
              )}

              {role === 'viewer' && (
                <div className="pt-3 mt-3 border-t border-pink-200/60">
                  <button
                    type="button"
                    disabled={downloadingManual}
                    onClick={handleDownloadUserManual}
                    className="w-full flex items-center justify-center space-x-2 bg-pink-600 text-white px-5 py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-pink-700 transition-all shadow-md shadow-pink-200 disabled:opacity-50 cursor-pointer"
                    title="Descargar Manual de Usuario del Panel del Viewer en Word (.docx)"
                  >
                    {downloadingManual ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <BookMarked className="h-4 w-4 shrink-0" />
                    )}
                    <span>{downloadingManual ? 'Generando...' : 'Manual de Usuario'}</span>
                  </button>
                </div>
              )}
            </nav>

            <div className={`p-6 border-t ${theme.divider}`}>
              <NavLink
                to="/"
                className={`flex items-center space-x-3 px-5 py-4 rounded-2xl text-sm font-bold transition-all border border-transparent ${theme.backLink}`}
              >
                <ArrowLeft className="h-5 w-5" />
                <span>Volver al Repositorio</span>
              </NavLink>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isCollapsed ? '96px' : '256px' }}
        className={`${theme.sidebarDesktopBg} border-r flex flex-col hidden lg:flex relative group transition-all`}
      >
        {/* Toggle Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`absolute -right-3 top-24 h-6 w-6 border rounded-full flex items-center justify-center shadow-sm z-10 transition-all opacity-0 group-hover:opacity-100 ${theme.collapseBtn}`}
        >
          {isCollapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
        </button>

        <div className={`p-8 border-b ${theme.sidebarHeader} overflow-hidden ${isCollapsed ? 'px-4 flex flex-col items-center' : ''}`}>
          <div className={`flex items-center ${theme.brandText} mb-6 transition-all ${isCollapsed ? 'justify-center' : 'space-x-2'}`}>
            {settings?.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="h-10 w-auto object-contain flex-shrink-0" referrerPolicy="no-referrer" />
            ) : (
              <GraduationCap className="h-8 w-8 flex-shrink-0" />
            )}
            {!isCollapsed && (
              <span className="font-extrabold text-xl tracking-tight transition-opacity whitespace-nowrap overflow-hidden text-ellipsis">
                {roleLabel}
              </span>
            )}
          </div>
          <div className={`flex items-center transition-all ${isCollapsed ? 'justify-center' : 'space-x-3'}`}>
            <div className={`rounded-xl flex items-center justify-center text-white font-bold transition-all shadow-md ${theme.avatar} ${isCollapsed ? 'w-12 h-12 text-lg' : 'w-10 h-10 text-sm'}`}>
              {profile?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-bold truncate ${theme.userName}`}>{profile?.fullName || roleLabel}</p>
                <p className={`text-[10px] font-bold uppercase tracking-widest ${theme.roleText}`}>{profile?.role}</p>
              </div>
            )}
          </div>
        </div>

        <nav className={`flex-1 p-6 space-y-2 overflow-y-auto ${isCollapsed ? 'px-4' : ''}`}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-xl text-sm font-bold transition-all group/nav ${
                  isActive
                    ? `${theme.navActive} shadow-lg`
                    : theme.navInactive
                } ${isCollapsed ? 'justify-center space-x-0' : 'space-x-3'}`
              }
              title={isCollapsed ? item.label : ''}
            >
              <item.icon className={`h-5 w-5 flex-shrink-0 transition-transform ${isCollapsed ? 'group-hover/nav:scale-110' : ''}`} />
              {!isCollapsed && <span className="transition-opacity whitespace-nowrap">{item.label}</span>}
            </NavLink>
          ))}

          {role === 'admin' && (
            <div className={`pt-3 mt-3 border-t ${theme.divider} space-y-2`}>
              <button
                type="button"
                disabled={backingUp || restoring}
                onClick={handleFullDatabaseBackup}
                title={isCollapsed ? 'Respaldar BD' : 'Descargar respaldo completo de todas las colecciones en un archivo JSON restaurable'}
                className={`w-full inline-flex items-center justify-center bg-blue-600 text-white rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-blue-500 transition-all shadow-lg shadow-blue-950/30 disabled:opacity-50 cursor-pointer ${
                  isCollapsed ? 'p-3' : 'px-4 py-3 space-x-2'
                }`}
              >
                {backingUp ? (
                  <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
                ) : (
                  <Download className="h-4 w-4 flex-shrink-0" />
                )}
                {!isCollapsed && (
                  <span className="whitespace-nowrap">{backingUp ? 'Generando...' : 'Respaldar BD'}</span>
                )}
              </button>

              <label
                title={isCollapsed ? 'Restaurar BD' : 'Cargar un archivo JSON de respaldo para restaurar la base de datos en Firebase'}
                className={`w-full inline-flex items-center justify-center bg-slate-800 text-amber-300 border border-amber-500/40 rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-slate-700/90 transition-all cursor-pointer ${
                  isCollapsed ? 'p-2.5' : 'px-4 py-2.5 space-x-2'
                } ${backingUp || restoring ? 'opacity-50 pointer-events-none' : ''}`}
              >
                {restoring ? (
                  <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
                ) : (
                  <Upload className="h-4 w-4 flex-shrink-0" />
                )}
                {!isCollapsed && (
                  <span className="whitespace-nowrap">{restoring ? 'Restaurando...' : 'Restaurar BD'}</span>
                )}
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  disabled={backingUp || restoring}
                  onChange={handleSelectRestoreFile}
                />
              </label>

              <button
                type="button"
                disabled={downloadingManual}
                onClick={handleDownloadUserManual}
                title={isCollapsed ? 'Manual de Usuario (.docx)' : 'Descargar Manual de Usuario del Panel de Administración en Word (.docx)'}
                className={`w-full inline-flex items-center justify-center bg-slate-800 text-sky-300 border border-sky-500/40 rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-slate-700/90 transition-all disabled:opacity-50 cursor-pointer ${
                  isCollapsed ? 'p-3' : 'px-4 py-3 space-x-2'
                }`}
              >
                {downloadingManual ? (
                  <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
                ) : (
                  <BookMarked className="h-4 w-4 flex-shrink-0" />
                )}
                {!isCollapsed && (
                  <span className="whitespace-nowrap">{downloadingManual ? 'Generando...' : 'Manual de Usuario'}</span>
                )}
              </button>
            </div>
          )}

          {role === 'editor' && (
            <div className={`pt-3 mt-3 border-t ${theme.divider}`}>
              <button
                type="button"
                disabled={downloadingManual}
                onClick={handleDownloadUserManual}
                title={isCollapsed ? 'Manual de Usuario (.docx)' : 'Descargar Manual de Usuario del Panel del Editor en Word (.docx)'}
                className={`w-full inline-flex items-center justify-center bg-teal-700 text-white rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-teal-800 transition-all shadow-md shadow-teal-200 disabled:opacity-50 cursor-pointer ${
                  isCollapsed ? 'p-3' : 'px-4 py-3 space-x-2'
                }`}
              >
                {downloadingManual ? (
                  <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
                ) : (
                  <BookMarked className="h-4 w-4 flex-shrink-0" />
                )}
                {!isCollapsed && (
                  <span className="whitespace-nowrap">{downloadingManual ? 'Generando...' : 'Manual de Usuario'}</span>
                )}
              </button>
            </div>
          )}

          {role === 'viewer' && (
            <div className={`pt-3 mt-3 border-t ${theme.divider}`}>
              <button
                type="button"
                disabled={downloadingManual}
                onClick={handleDownloadUserManual}
                title={isCollapsed ? 'Manual de Usuario (.docx)' : 'Descargar Manual de Usuario del Panel del Viewer en Word (.docx)'}
                className={`w-full inline-flex items-center justify-center bg-pink-600 text-white rounded-2xl text-xs font-extrabold uppercase tracking-wider hover:bg-pink-700 transition-all shadow-md shadow-pink-200 disabled:opacity-50 cursor-pointer ${
                  isCollapsed ? 'p-3' : 'px-4 py-3 space-x-2'
                }`}
              >
                {downloadingManual ? (
                  <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
                ) : (
                  <BookMarked className="h-4 w-4 flex-shrink-0" />
                )}
                {!isCollapsed && (
                  <span className="whitespace-nowrap">{downloadingManual ? 'Generando...' : 'Manual de Usuario'}</span>
                )}
              </button>
            </div>
          )}
        </nav>

        <div className={`p-6 border-t ${theme.divider} ${isCollapsed ? 'px-4' : ''}`}>
          <NavLink
            to="/"
            title={isCollapsed ? "Volver" : ""}
            className={`flex items-center rounded-xl text-sm font-bold transition-all border border-transparent ${theme.backLink} ${isCollapsed ? 'justify-center py-4 space-x-0' : 'px-4 py-3 space-x-3'}`}
          >
            <ArrowLeft className="h-5 w-5 flex-shrink-0" />
            {!isCollapsed && <span className="whitespace-nowrap font-bold">Volver</span>}
          </NavLink>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className={`flex-1 overflow-y-auto ${theme.mainBg} relative pt-16 lg:pt-0`}>
        <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
          {pendingRestore && (
            <div className="mb-6 p-6 bg-orange-50 border border-orange-200 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-start space-x-3">
                <div className="p-2.5 bg-orange-100 text-orange-700 rounded-xl shrink-0">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-orange-950">
                    Archivo listo para restaurar: {pendingRestore.filename}
                  </h3>
                  <p className="text-xs text-orange-800 font-medium mt-1">
                    Contenido detectado: <strong>{pendingRestore.summary}</strong>. Los registros existentes se conservarán y se importarán todos los registros faltantes en Firebase Firestore.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={restoring}
                  onClick={() => setPendingRestore(null)}
                  className="px-4 py-2.5 bg-white text-gray-600 border border-gray-200 rounded-xl text-xs font-extrabold uppercase tracking-wider hover:bg-gray-50 transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={restoring}
                  onClick={handleConfirmRestore}
                  className="inline-flex items-center space-x-2 px-5 py-2.5 bg-orange-600 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider hover:bg-orange-700 transition-all shadow-md shadow-orange-200 disabled:opacity-60 cursor-pointer"
                >
                  {restoring ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  <span>{restoring ? 'Restaurando...' : 'Confirmar Restauración'}</span>
                </button>
              </div>
            </div>
          )}
          {backupFeedback && (
            <div
              className={`mb-6 p-4 rounded-2xl flex items-center justify-between gap-3 text-sm font-bold border shadow-sm ${
                backupFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              <div className="flex items-center space-x-2">
                {backupFeedback.type === 'success' ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                ) : (
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                )}
                <span>{backupFeedback.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setBackupFeedback(null)}
                className="text-xs font-black uppercase tracking-wider hover:underline shrink-0 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}
          <div key={restoreVersion}>
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
