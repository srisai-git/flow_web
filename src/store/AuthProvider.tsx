import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { UserPreferences, UserProfile, UserRole } from '@/types';
import { AUTH_EVENTS, STORAGE_KEYS } from '@/utils';
import { AuthContext, type AuthSession } from './authContext';

function loadInitialSession(): AuthSession {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AuthSession>;
      if (parsed && typeof parsed.isAuthenticated === 'boolean') {
        return {
          isAuthenticated: parsed.isAuthenticated,
          isOnboardingCompleted: Boolean(parsed.isOnboardingCompleted),
          user: parsed.user ?? null,
          preferences: parsed.preferences ?? null,
        };
      }
    }
  } catch {
    // Ignore malformed local storage
  }
  return {
    isAuthenticated: false,
    isOnboardingCompleted: false,
    user: null,
    preferences: null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession>(loadInitialSession);

  const persist = useCallback((next: AuthSession) => {
    setSession(next);
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(next));
  }, []);

  const loginSession = useCallback(
    (
      user: UserProfile,
      onboardingCompleted = true,
      token?: string,
      preferences: UserPreferences | null = null,
    ) => {
      if (token) {
        localStorage.setItem(STORAGE_KEYS.TOKEN, token);
      } else {
        localStorage.setItem(STORAGE_KEYS.TOKEN, String(user.id));
      }
      persist({
        isAuthenticated: true,
        isOnboardingCompleted: onboardingCompleted,
        user,
        preferences,
      });
    },
    [persist],
  );

  const updateSessionUser = useCallback((updates: Partial<UserProfile>) => {
    setSession((prev) => {
      if (!prev.user) return prev;
      const next: AuthSession = {
        ...prev,
        user: { ...prev.user, ...updates },
      };
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(next));
      return next;
    });
  }, []);

  const updateSessionPreferences = useCallback((preferences: UserPreferences | null) => {
    setSession((prev) => {
      const next: AuthSession = {
        ...prev,
        preferences,
      };
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(next));
      return next;
    });
  }, []);

  const completeOnboarding = useCallback((preferences?: UserPreferences | null) => {
    setSession((prev) => {
      const next: AuthSession = {
        ...prev,
        isOnboardingCompleted: true,
        preferences: preferences !== undefined ? preferences : prev.preferences,
      };
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(next));
      return next;
    });
  }, []);

  const logoutSession = useCallback(() => {
    const empty: AuthSession = {
      isAuthenticated: false,
      isOnboardingCompleted: false,
      user: null,
      preferences: null,
    };
    setSession(empty);
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      logoutSession();
    };
    window.addEventListener(AUTH_EVENTS.SESSION_EXPIRED, handleSessionExpired);
    return () => {
      window.removeEventListener(AUTH_EVENTS.SESSION_EXPIRED, handleSessionExpired);
    };
  }, [logoutSession]);

  const role: UserRole = !session.isAuthenticated
    ? 'guest'
    : !session.isOnboardingCompleted
      ? 'onboarding'
      : 'user';

  return (
    <AuthContext.Provider
      value={{
        ...session,
        role,
        loginSession,
        updateSessionUser,
        updateSessionPreferences,
        completeOnboarding,
        logoutSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
