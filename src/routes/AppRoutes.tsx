import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShellLayout, AuthLayout, OnboardingLayout } from '@/layouts';
import {
  AboutPage,
  ActivitiesPage,
  DashboardPage,
  DataAiPage,
  DesignSystemPage,
  EditProfilePage,
  ExportPage,
  ForgotPasswordPage,
  GrootAiPage,
  InsightsPage,
  LoginPage,
  NotificationsPage,
  OnboardingPage,
  ProfilePage,
  SignupPage,
  TimerPage,
  WelcomePage,
} from '@/pages';
import { RoleRoute } from './RouteGuards';
import { ROUTES } from './paths';

function withAppShell(node: ReactNode) {
  return (
    <RoleRoute allowedRoles={['user']}>
      <AppShellLayout>{node}</AppShellLayout>
    </RoleRoute>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Public / Guest Routes */}
      <Route
        path={ROUTES.WELCOME}
        element={
          <RoleRoute allowedRoles={['guest']}>
            <AuthLayout
              title="Welcome to FocusFlow"
              subtitle="Mindful deep work, task prioritization, and habit consistency."
            >
              <WelcomePage />
            </AuthLayout>
          </RoleRoute>
        }
      />
      <Route
        path={ROUTES.LOGIN}
        element={
          <RoleRoute allowedRoles={['guest']}>
            <AuthLayout
              title="Welcome back"
              subtitle="Sign in to sync your focus sessions, tasks, and streaks."
            >
              <LoginPage />
            </AuthLayout>
          </RoleRoute>
        }
      />
      <Route
        path={ROUTES.SIGNUP}
        element={
          <RoleRoute allowedRoles={['guest']}>
            <AuthLayout
              title="Create your account"
              subtitle="Start building deep focus habits in under a minute."
            >
              <SignupPage />
            </AuthLayout>
          </RoleRoute>
        }
      />
      <Route
        path={ROUTES.FORGOT_PASSWORD}
        element={
          <RoleRoute allowedRoles={['guest']}>
            <AuthLayout
              title="Reset password"
              subtitle="Enter your registered email and choose a new password."
            >
              <ForgotPasswordPage />
            </AuthLayout>
          </RoleRoute>
        }
      />

      {/* Onboarding Route */}
      <Route
        path={ROUTES.ONBOARDING}
        element={
          <RoleRoute allowedRoles={['onboarding']}>
            <OnboardingLayout
              title="Make It Yours"
              subtitle="Tailor your primary focus area, daily focus hour target, and preferred interval."
            >
              <OnboardingPage />
            </OnboardingLayout>
          </RoleRoute>
        }
      />

      {/* Authenticated App Shell Routes */}
      <Route
        path={ROUTES.HOME}
        element={
          <RoleRoute allowedRoles={['user']}>
            <Navigate to={ROUTES.DASHBOARD} replace />
          </RoleRoute>
        }
      />
      <Route path={ROUTES.DESIGN_SYSTEM} element={withAppShell(<DesignSystemPage />)} />
      <Route path={ROUTES.DASHBOARD} element={withAppShell(<DashboardPage />)} />
      <Route path={ROUTES.TIMER} element={withAppShell(<TimerPage />)} />
      <Route path={ROUTES.ACTIVITIES} element={withAppShell(<ActivitiesPage />)} />
      <Route path={ROUTES.TASKS} element={withAppShell(<ActivitiesPage />)} />
      <Route path={ROUTES.HABITS} element={withAppShell(<ActivitiesPage />)} />
      <Route path={ROUTES.INSIGHTS} element={withAppShell(<InsightsPage />)} />
      <Route path={ROUTES.FOCUS_ANALYSIS} element={withAppShell(<InsightsPage />)} />
      <Route path={ROUTES.DISTRACTION_ANALYSIS} element={withAppShell(<InsightsPage />)} />
      <Route path={ROUTES.GROOT_AI} element={withAppShell(<GrootAiPage />)} />
      <Route path={ROUTES.PROFILE} element={withAppShell(<ProfilePage />)} />
      <Route path={ROUTES.EDIT_PROFILE} element={withAppShell(<EditProfilePage />)} />
      <Route path={ROUTES.NOTIFICATIONS} element={withAppShell(<NotificationsPage />)} />
      <Route path={ROUTES.DATA_AI} element={withAppShell(<DataAiPage />)} />
      <Route path={ROUTES.EXPORT} element={withAppShell(<ExportPage />)} />
      <Route path={ROUTES.ABOUT} element={withAppShell(<AboutPage />)} />

      <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  );
}
