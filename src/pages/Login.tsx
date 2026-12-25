import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Loader2, GraduationCap, ShieldCheck, Cloud, ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { useSettings } from '../contexts/SettingsContext';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, loginWithGoogle } = useAuth();
  const { settings } = useSettings();

  const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/admin';

  useEffect(() => {
    if (user && profile) {
      if (profile.role === 'admin') {
        navigate(from === '/login' ? '/admin' : from, { replace: true });
      } else if (profile.role === 'editor') {
        const editorAllowed = from === '/admin/projects' || from === '/admin/reports';
        navigate(editorAllowed ? from : '/admin/projects', { replace: true });
      } else {
        const viewerAllowed =
          from === '/admin' || from === '/admin/projects' || from === '/admin/reports';
        navigate(viewerAllowed ? from : '/admin', { replace: true });
      }
    }
  }, [user, profile, navigate, from]);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await loginWithGoogle();
    } catch (err: unknown) {
      console.error('Google login error:', err);
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Se cerró la ventana de inicio de sesión antes de completar el proceso.');
      } else if (code === 'auth/popup-blocked') {
        setError('El navegador bloqueó la ventana emergente. Permite ventanas emergentes e intenta nuevamente.');
      } else {
        setError((err as Error)?.message || 'No se pudo iniciar sesión con Google.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Logo/Brand */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 mb-4">
            {settings?.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="w-10 h-10 object-contain" referrerPolicy="no-referrer" />
            ) : (
              <GraduationCap className="h-10 w-10 text-white" />
            )}
          </div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight text-center">
            {settings?.title || 'Repositorio Digital UPTM'}
          </h1>
          <p className="text-gray-500 font-bold uppercase text-[10px] tracking-widest mt-1">
            Acceso Institucional con Firebase
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-[2.5rem] p-8 sm:p-10 shadow-2xl shadow-blue-100 border border-gray-100">
          <div className="mb-8">
            <h2 className="text-xl font-extrabold text-gray-900 mb-2">Iniciar Sesión</h2>
            <p className="text-sm text-gray-500 font-medium leading-relaxed">
              Autentícate con tu cuenta de Google autorizada para administrar proyectos, carreras y respaldos en Firebase Firestore.
            </p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center space-x-3"
            >
              <div className="flex-shrink-0 w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                <span className="text-red-600 font-bold text-lg">!</span>
              </div>
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </motion.div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full py-4 px-6 bg-white border-2 border-gray-200 text-gray-800 rounded-[1.25rem] font-extrabold text-sm hover:border-blue-500 hover:bg-blue-50/40 transition-all shadow-sm disabled:opacity-50 flex items-center justify-center space-x-3 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                <span>Conectando con Google...</span>
              </>
            ) : (
              <>
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                <span>Continuar con Google</span>
              </>
            )}
          </button>

          <div className="mt-8 pt-6 border-t border-gray-50 flex items-center justify-center space-x-6 text-gray-400">
            <div className="flex items-center space-x-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Firebase Auth</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <Cloud className="h-4 w-4 text-blue-500" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Firestore Cloud</span>
            </div>
          </div>
        </div>

        {/* Back link */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-8 inline-flex items-center space-x-2 text-gray-400 hover:text-blue-600 font-bold uppercase text-[10px] tracking-widest transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Volver a la Galería Pública</span>
        </button>
      </motion.div>
    </div>
  );
}
