import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, LogOut, LayoutDashboard, GraduationCap } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';

export default function Navbar() {
  const { user, profile, isEditor, logout } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center space-x-2">
            {settings?.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="h-10 w-auto object-contain" referrerPolicy="no-referrer" />
            ) : (
              <GraduationCap className="h-8 w-8 text-blue-600" />
            )}
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 hidden lg:block">
              {settings?.title || 'Repositorio Digital UPTM'}
            </span>
          </Link>

          <div className="flex items-center space-x-4">
            <Link to="/" className="text-gray-600 hover:text-blue-600 px-3 py-2 text-sm font-medium transition-colors">
              Explorar
            </Link>

            {user && (
              <Link
                to={profile?.role === 'editor' ? '/admin/projects' : '/admin'}
                className="flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-bold transition-all bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>{profile?.role === 'viewer' ? 'Mi Panel' : 'Panel de Control'}</span>
              </Link>
            )}

            {user ? (
              <div className="flex items-center space-x-4">
                <div className="flex flex-col items-end mr-2 hidden md:flex">
                  <span className="text-xs font-semibold text-gray-900">
                    {profile?.fullName || user.displayName || user.email}
                  </span>
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider">
                    {profile?.role || 'viewer'}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 bg-gray-50 text-gray-700 px-4 py-2 rounded-full hover:bg-gray-100 transition-all text-sm font-medium border border-gray-200"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Salir</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center space-x-2 bg-blue-600 text-white px-5 py-2 rounded-full hover:bg-blue-700 transition-all text-sm font-medium shadow-sm hover:shadow-md"
              >
                <LogIn className="h-4 w-4" />
                <span>Entrar</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
