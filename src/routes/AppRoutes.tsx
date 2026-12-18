import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { FlowSpinner } from '@/components';
import { AppShellLayout, AuthLayout, OnboardingLayout } from '@/layouts';
import { RoleRoute } from './RouteGuards';
import { ROUTES } from './paths';

const WelcomePage = lazy(() =>
  import('@/pages/auth/WelcomePage').then((m) => ({ default: m.WelcomePage })),
);
const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const SignupPage = lazy(() =>
  import('@/pages/auth/SignupPage').then((m) => ({ default: m.SignupPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const OnboardingPage = lazy(() =>
  import('@/pages/auth/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
);
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const TimerPage = lazy(() =>
  import('@/pages/TimerPage').then((m) => ({ default: m.TimerPage })),
);
const FlowGardenPage = lazy(() =>
  import('@/pages/FlowGardenPage').then((m) => ({ default: m.FlowGardenPage })),
);
const ActivitiesPage = lazy(() =>
  import('@/pages/ActivitiesPage').then((m) => ({ default: m.ActivitiesPage })),
);
const InsightsPage = lazy(() =>
  import('@/pages/InsightsPage').then((m) => ({ default: m.InsightsPage })),
);
const GrootAiPage = lazy(() =>
  import('@/pages/GrootAiPage').then((m) => ({ default: m.GrootAiPage })),
);
const ProfilePage = lazy(() =>
  import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const EditProfilePage = lazy(() =>
  import('@/pages/EditProfilePage').then((m) => ({ default: m.EditProfilePage })),
);
const NotificationsPage = lazy(() =>
  import('@/pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
);
const DataAiPage = lazy(() =>
  import('@/pages/DataAiPage').then((m) => ({ default: m.DataAiPage })),
);
const ExportPage = lazy(() =>
  import('@/pages/ExportPage').then((m) => ({ default: m.ExportPage })),
);
const AboutPage = lazy(() =>
  import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const DesignSystemPage = lazy(() =>
  import('@/pages/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage })),
);

function RouteLoader() {
  return (
    <div
      className="flex min-h-[240px] items-center justify-center p-8"
      role="status"
      aria-label="Loading page"
    >
      <FlowSpinner size={30} />
    </div>
  );
}

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<RouteLoader />}>{node}</Suspense>;
}

function withAppShell(node: ReactNode) {
  return (
    <RoleRoute allowedRoles={['user']}>
      <AppShellLayout>{withSuspense(node)}</AppShellLayout>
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
              {withSuspense(<WelcomePage />)}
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
              {withSuspense(<LoginPage />)}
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
              {withSuspense(<SignupPage />)}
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
              {withSuspense(<ForgotPasswordPage />)}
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
              {withSuspense(<OnboardingPage />)}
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
      <Route path={ROUTES.GARDEN} element={withAppShell(<FlowGardenPage />)} />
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
