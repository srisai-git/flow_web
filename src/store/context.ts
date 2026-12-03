import { createContext } from 'react';

export type ThemeMode = 'dark' | 'light';

export interface AppContextValue {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
}

export const AppContext = createContext<AppContextValue | undefined>(undefined);
