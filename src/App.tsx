import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ToastContainer } from '@/components';
import { useToast } from '@/hooks';
import { AppRoutes } from '@/routes';
import { AppProvider, AuthProvider, TimerProvider, ToastProvider } from '@/store';
import { AUTH_EVENTS } from '@/utils';

function SessionExpiryWatcher() {
  const { showToast } = useToast();

  useEffect(() => {
    const handleSessionExpired = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      showToast({
        variant: 'warning',
        title: 'Session ended',
        description: detail?.message || 'Please sign in again to continue.',
      });
    };

    window.addEventListener(AUTH_EVENTS.SESSION_EXPIRED, handleSessionExpired);
    return () => {
      window.removeEventListener(AUTH_EVENTS.SESSION_EXPIRED, handleSessionExpired);
    };
  }, [showToast]);

  return null;
}

export function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <ToastProvider>
          <TimerProvider>
            <BrowserRouter>
              <SessionExpiryWatcher />
              <AppRoutes />
              <ToastContainer />
            </BrowserRouter>
          </TimerProvider>
        </ToastProvider>
      </AuthProvider>
    </AppProvider>
  );
}

export default App;
