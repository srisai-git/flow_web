import { useEffect, useState, type ReactNode } from 'react';
import { STORAGE_KEYS } from '@/utils';
import { AppContext, type ThemeMode } from './context';

/**
 * Root application store provider (theme & global UI preferences).
 */
export function AppProvider({ children }: { children: ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', themeMode);
    root.classList.toggle('dark', themeMode === 'dark');
  }, [themeMode]);

  const setThemeMode = (mode: ThemeMode) => {
    localStorage.setItem(STORAGE_KEYS.THEME, mode);
    setThemeModeState(mode);
  };

  return (
    <AppContext.Provider value={{ themeMode, setThemeMode }}>
      {children}
    </AppContext.Provider>
  );
}
