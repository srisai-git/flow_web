import { useContext } from 'react';
import { AppContext, type AppContextValue } from '@/store/context';

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppStore must be used within an AppProvider');
  }
  return ctx;
}
