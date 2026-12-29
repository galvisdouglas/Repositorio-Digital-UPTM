import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  Github,
  Loader2,
  LogOut,
  RefreshCw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  authorityService,
  careerService,
  projectService,
} from '../services/firestoreService';
import { useSettings } from '../contexts/SettingsContext';

export interface GitHubSyncRecord {
  syncedAt: string;
  repoOwner: string;
  repoName: string;
  repoFullName: string;
  branch: string;
  commitSha: string;
  commitUrl: string;
  filesSynced: number;
  message: string;
  syncedBy: string;
}

interface GitHubStatusResponse {
  configured: boolean;
  connected: boolean;
  username: string;
  avatarUrl: string | null;
  repoName: string;
  lastSync: GitHubSyncRecord | null;
}

function formatSyncDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);
}

export default function GitHubSyncCard() {
  const { settings } = useSettings();
  const [status, setStatus] = useState<GitHubStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [repoName, setRepoName] = useState('repositorio-digital-uptm');
  const [commitMessage, setCommitMessage] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const clearPopupResources = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    popupRef.current = null;
  }, []);

  const fetchStatus = useCallback(async (silent = false) => {
    if (!silent) setLoadingStatus(true);
    try {
      const res = await fetch('/api/github/status', {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('No se pudo consultar el estado de GitHub.');
      const data = (await res.json()) as GitHubStatusResponse;
      setStatus(data);
      if (data.repoName) {
        setRepoName((prev) => (prev === 'repositorio-digital-uptm' ? data.repoName : prev));
      }
      return data;
    } catch (err) {
      console.error('[GitHubSyncCard] Error cargando estado:', err);
      return null;
    } finally {
      if (!silent) setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;

      const data = event.data as { type?: string; error?: string } | null;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'OAUTH_AUTH_SUCCESS') {
        clearPopupResources();
        setConnecting(false);
        fetchStatus(true).then((updated) => {
          setFeedback({
            type: 'success',
            message: `Cuenta de GitHub @${updated?.username || 'galvisdouglas'} conectada correctamente. Ya puedes sincronizar tus cambios.`,
          });
        });
      } else if (data.type === 'OAUTH_AUTH_ERROR') {
        clearPopupResources();
        setConnecting(false);
        setFeedback({
          type: 'error',
          message: data.error || 'No se pudo autorizar la conexión con GitHub.',
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      clearPopupResources();
    };
  }, [clearPopupResources, fetchStatus]);

  const handleConnect = async () => {
    if (connecting) return;
    setFeedback(null);
    setConnecting(true);

    try {
      const res = await fetch('/api/github/auth/url', {
        credentials: 'include',
        cache: 'no-store',
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };

      if (!res.ok || !data.url) {
        setConnecting(false);
        setFeedback({
          type: 'error',
          message:
            data.error ||
            'Configura GITHUB_CLIENT_ID y GITHUB_CLIENT_SECRET en los secretos del proyecto para conectar con GitHub.',
        });
        return;
      }

      const popup = window.open(
        data.url,
        'github_oauth_popup',
        'width=620,height=720,menubar=no,toolbar=no,status=no',
      );

      if (!popup) {
        setConnecting(false);
        setFeedback({
          type: 'error',
          message: 'El navegador bloqueó la ventana emergente de GitHub. Permite ventanas emergentes e intenta nuevamente.',
        });
        return;
      }

      popupRef.current = popup;
      pollTimerRef.current = window.setInterval(async () => {
        if (!popupRef.current || popupRef.current.closed) {
          clearPopupResources();
          setConnecting(false);
          const updated = await fetchStatus(true);
          if (updated?.connected) {
            setFeedback({
              type: 'success',
              message: `Cuenta de GitHub @${updated.username} conectada correctamente.`,
            });
          }
        }
      }, 500);
    } catch (err) {
      console.error('[GitHubSyncCard] Error iniciando OAuth:', err);
      setConnecting(false);
      setFeedback({
        type: 'error',
        message: 'No se pudo iniciar la autenticación con GitHub.',
      });
    }
  };

  const handleSync = async () => {
    if (syncing) return;
    const cleanRepo = repoName.trim().replace(/[^a-zA-Z0-9._-]/g, '');
    if (!cleanRepo) {
      setFeedback({
        type: 'error',
        message: 'Indica un nombre válido para el repositorio de GitHub.',
      });
      setShowOptions(true);
      return;
    }

    setSyncing(true);
    setFeedback(null);

    try {
      // Recopila un respaldo del catálogo público de Firestore (sin contraseñas ni datos privados)
      let catalogSnapshot: Record<string, unknown> | null = null;
      try {
        const [projects, careers, authorities] = await Promise.all([
          projectService.getAll().catch(() => []),
          careerService.getAll().catch(() => []),
          authorityService.getAll().catch(() => []),
        ]);
        catalogSnapshot = {
          exportedAt: new Date().toISOString(),
          counts: {
            projects: projects.length,
            careers: careers.length,
            authorities: authorities.length,
          },
          settings: settings || null,
          careers,
          authorities,
          projects,
        };
      } catch {
        catalogSnapshot = null;
      }

      const res = await fetch('/api/github/sync', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          repoName: cleanRepo,
          commitMessage: commitMessage.trim() || undefined,
          catalogSnapshot,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        lastSync?: GitHubSyncRecord;
        error?: string;
      };

      if (res.status === 401) {
        await fetchStatus(true);
        setFeedback({
          type: 'error',
          message: data.error || 'Tu sesión de GitHub expiró. Conecta nuevamente tu cuenta galvisdouglas.',
        });
        return;
      }

      if (!res.ok || !data.lastSync) {
        setFeedback({
          type: 'error',
          message: data.error || 'No se pudo sincronizar con GitHub.',
        });
        return;
      }

      setStatus((prev) =>
        prev
          ? {
              ...prev,
              repoName: data.lastSync!.repoName,
              lastSync: data.lastSync!,
            }
          : prev,
      );
      setCommitMessage('');
      setShowOptions(false);
      setFeedback({
        type: 'success',
        message: `Sincronización completada en ${data.lastSync.repoFullName} (${data.lastSync.filesSynced} archivos enviados).`,
      });
    } catch (err) {
      console.error('[GitHubSyncCard] Error en sincronización:', err);
      setFeedback({
        type: 'error',
        message: 'Error de red al intentar sincronizar con GitHub.',
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = async () => {
    if (disconnecting) return;
    setDisconnecting(true);
    setFeedback(null);
    try {
      await fetch('/api/github/logout', {
        method: 'POST',
        credentials: 'include',
      });
      await fetchStatus(true);
      setFeedback({
        type: 'info',
        message: 'Sesión de GitHub cerrada. El historial de la última sincronización se conserva.',
      });
    } catch (err) {
      console.error('[GitHubSyncCard] Error cerrando sesión de GitHub:', err);
    } finally {
      setDisconnecting(false);
    }
  };

  const lastSync = status?.lastSync || null;
  const activeUsername = status?.username || 'galvisdouglas';
  const callbackUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '/auth/callback';

  return (
    <section
      aria-label="Sincronización con GitHub"
      className="mb-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden"
    >
      <div className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Cuenta y última sincronización */}
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Github className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">
                Sincronización GitHub
              </h3>
              <span className="text-xs font-bold text-slate-600">
                @{activeUsername}
                <span className="text-slate-400 font-normal">/{repoName || 'repositorio-digital-uptm'}</span>
              </span>
              {!loadingStatus && (
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
                    status?.connected ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      status?.connected ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                  {status?.connected ? 'Conectado' : 'Sin conectar'}
                </span>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Última sincronización:</span>
                {loadingStatus ? (
                  <span className="text-slate-400">Consultando...</span>
                ) : lastSync ? (
                  <strong className="text-slate-800 font-bold tabular-nums">
                    {formatSyncDateTime(lastSync.syncedAt)}
                  </strong>
                ) : (
                  <span className="text-slate-400 font-medium">Sin sincronizaciones registradas</span>
                )}
              </span>

              {lastSync && (
                <>
                  <span className="text-slate-300 hidden sm:inline">|</span>
                  <a
                    href={lastSync.commitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 font-semibold hover:underline tabular-nums"
                    title={lastSync.message}
                  >
                    <GitBranch className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {lastSync.branch} · #{lastSync.commitSha.slice(0, 7)} ({lastSync.filesSynced} archivos)
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Acciones */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowOptions((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
              showOptions
                ? 'bg-slate-100 border-slate-300 text-slate-900'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
            title="Configurar repositorio y mensaje de commit"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Opciones</span>
          </button>

          {status?.connected ? (
            <>
              <button
                type="button"
                disabled={syncing}
                onClick={handleSync}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold tracking-wide hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {syncing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>{syncing ? 'Sincronizando...' : 'Sincronizar con GitHub'}</span>
              </button>

              <button
                type="button"
                disabled={disconnecting || syncing}
                onClick={handleDisconnect}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-red-50 hover:border-red-200 hover:text-red-700 transition-colors disabled:opacity-50 cursor-pointer"
                title="Desconectar sesión de GitHub"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Desconectar</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={connecting || loadingStatus}
              onClick={handleConnect}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold tracking-wide hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {connecting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Github className="h-3.5 w-3.5" />
              )}
              <span>
                {connecting ? 'Autorizando...' : 'Conectar y Sincronizar (galvisdouglas)'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Opciones de repositorio y mensaje de commit */}
      {showOptions && (
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200/80 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="github-repo-name"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Repositorio destino en @{activeUsername}
            </label>
            <input
              id="github-repo-name"
              type="text"
              value={repoName}
              onChange={(e) => setRepoName(e.target.value)}
              placeholder="repositorio-digital-uptm"
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Si el repositorio no existe aún en tu cuenta, se creará automáticamente al sincronizar.
            </p>
          </div>

          <div>
            <label
              htmlFor="github-commit-message"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Nota de la modificación (opcional)
            </label>
            <input
              id="github-commit-message"
              type="text"
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
              placeholder="Ej.: Actualización de proyectos y catálogo PNF"
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Al sincronizar se guarda el código fuente y un respaldo actualizado del catálogo en GitHub.
            </p>
          </div>
        </div>
      )}

      {/* Aviso si aún no están configurados los secretos OAuth en el entorno */}
      {!loadingStatus && status && !status.configured && (
        <div className="px-5 py-3 bg-amber-50 border-t border-amber-200/80 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              Para activar el enlace directo con <strong>galvisdouglas</strong>, configura{' '}
              <code className="px-1 py-0.5 rounded bg-amber-100 font-mono text-[11px]">GITHUB_CLIENT_ID</code> y{' '}
              <code className="px-1 py-0.5 rounded bg-amber-100 font-mono text-[11px]">GITHUB_CLIENT_SECRET</code>{' '}
              en los secretos del proyecto usando el callback{' '}
              <code className="px-1 py-0.5 rounded bg-amber-100 font-mono text-[11px] break-all">{callbackUrl}</code>.
            </span>
          </div>
        </div>
      )}

      {/* Mensajes de confirmación o error */}
      {feedback && (
        <div
          className={`px-5 py-3 border-t text-xs font-bold flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span className="break-words">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-black/5 shrink-0 cursor-pointer"
            aria-label="Cerrar aviso"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </section>
  );
}
