import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppSettings } from '../types';

interface SettingsContextType {
  settings: AppSettings | null;
  loading: boolean;
  refreshSettings: () => Promise<void>;
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const SETTINGS_STORAGE_KEY = 'uptm_app_settings';

const DEFAULT_SETTINGS: AppSettings = {
  id: 'local-settings',
  title: 'Repositorio Digital UPTM',
  subtitle: 'Accede a los proyectos, tesis y trabajos especiales de grado de los egresados de la Universidad Politécnica Territorial del Estado Mérida Kléber Ramírez.',
  logoUrl: '',
  updatedAt: null,
};

function readStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS;
    return {
      id: 'local-settings',
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : DEFAULT_SETTINGS.title,
      subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : DEFAULT_SETTINGS.subtitle,
      logoUrl: typeof parsed.logoUrl === 'string' ? parsed.logoUrl : '',
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSettings = async () => {
    setSettings(readStoredSettings());
    setLoading(false);
  };

  const updateSettings = async (updates: Partial<AppSettings>) => {
    const current = readStoredSettings();
    const next: AppSettings = {
      ...current,
      title: updates.title !== undefined ? updates.title.trim() || DEFAULT_SETTINGS.title : current.title,
      subtitle: updates.subtitle !== undefined ? updates.subtitle : current.subtitle,
      logoUrl: updates.logoUrl !== undefined ? updates.logoUrl : current.logoUrl,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    setSettings(next);
  };

  useEffect(() => {
    refreshSettings();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
