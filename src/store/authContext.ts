import { createContext } from 'react';
import type { UserPreferences, UserProfile, UserRole } from '@/types';

export interface AuthSession {
  isAuthenticated: boolean;
  isOnboardingCompleted: boolean;
  user: UserProfile | null;
  preferences: UserPreferences | null;
}

export interface AuthContextValue extends AuthSession {
  role: UserRole;
  loginSession: (
    user: UserProfile,
    onboardingCompleted?: boolean,
    token?: string,
    preferences?: UserPreferences | null,
  ) => void;
  updateSessionUser: (user: Partial<UserProfile>) => void;
  updateSessionPreferences: (preferences: UserPreferences | null) => void;
  completeOnboarding: (preferences?: UserPreferences | null) => void;
  logoutSession: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
