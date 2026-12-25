import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { UserProfile, UserRole } from '../types';
import { logService, userService } from '../services/firestoreService';

const BOOTSTRAPPED_ADMIN_EMAILS = new Set([
  'galvisdouglas@gmail.com',
  'pdgj1965@gmail.com',
]);

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  authReady: boolean;
  isAdmin: boolean;
  isEditor: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  authReady: false,
  isAdmin: false,
  isEditor: false,
  loginWithGoogle: async () => {},
  logout: async () => {},
  refreshProfile: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  const loginWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setProfile(null);
    sessionStorage.clear();
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    try {
      const fresh = await userService.getById(auth.currentUser.uid);
      if (fresh) {
        setProfile(fresh);
      }
    } catch (err) {
      console.warn('No se pudo refrescar el perfil:', err);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setLoading(false);
        setAuthReady(true);
        return;
      }

      try {
        const emailLower = (firebaseUser.email || '').toLowerCase();
        const isBootstrappedAdmin =
          Boolean(firebaseUser.emailVerified) && BOOTSTRAPPED_ADMIN_EMAILS.has(emailLower);

        let userProfile = await userService.getById(firebaseUser.uid);

        if (!userProfile) {
          userProfile = await userService.createWithUid(firebaseUser.uid, {
            email: firebaseUser.email || '',
            fullName: firebaseUser.displayName || firebaseUser.email || 'Usuario UPTM',
            role: isBootstrappedAdmin ? UserRole.ADMIN : UserRole.VIEWER,
            provenance: 'Ejido: Municipio Campo Elías (Sede Central)',
            careerId: '',
          });
        } else if (isBootstrappedAdmin && userProfile.role !== UserRole.ADMIN) {
          await userService.update(firebaseUser.uid, { role: UserRole.ADMIN });
          userProfile = { ...userProfile, role: UserRole.ADMIN };
        }

        setProfile(userProfile);

        if (!sessionStorage.getItem(`logged_${firebaseUser.uid}`)) {
          try {
            await logService.add({
              userId: firebaseUser.uid,
              fullName: userProfile.fullName || firebaseUser.displayName || userProfile.email,
              email: userProfile.email,
              role: userProfile.role,
              provenance: userProfile.provenance || 'N/A',
              careerId: userProfile.careerId || 'N/A',
            });
            sessionStorage.setItem(`logged_${firebaseUser.uid}`, 'true');
          } catch (logErr) {
            console.warn('No se pudo registrar el log de auditoría:', logErr);
          }
        }
      } catch (err) {
        console.error('Error sincronizando perfil con Firestore:', err);
        const emailLower = (firebaseUser.email || '').toLowerCase();
        const isBootstrappedAdmin =
          Boolean(firebaseUser.emailVerified) && BOOTSTRAPPED_ADMIN_EMAILS.has(emailLower);
        setProfile({
          id: firebaseUser.uid,
          email: firebaseUser.email || '',
          fullName: firebaseUser.displayName || firebaseUser.email || 'Usuario',
          role: isBootstrappedAdmin ? UserRole.ADMIN : UserRole.VIEWER,
          createdAt: new Date().toISOString(),
        });
      } finally {
        setLoading(false);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const value: AuthContextType = {
    user,
    profile,
    loading,
    authReady,
    isAdmin: profile?.role === UserRole.ADMIN,
    isEditor: profile?.role === UserRole.ADMIN || profile?.role === UserRole.EDITOR,
    loginWithGoogle,
    logout,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
