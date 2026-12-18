export const ROUTES = {
  // Public / Auth
  WELCOME: '/welcome',
  LOGIN: '/login',
  SIGNUP: '/signup',
  FORGOT_PASSWORD: '/forgot-password',

  // Onboarding
  ONBOARDING: '/onboarding',

  // Authenticated Workspace
  HOME: '/',
  DASHBOARD: '/dashboard',
  TIMER: '/timer',
  GARDEN: '/garden',
  ACTIVITIES: '/activities',
  TASKS: '/activities/tasks',
  HABITS: '/activities/habits',
  INSIGHTS: '/insights',
  FOCUS_ANALYSIS: '/insights/focus',
  DISTRACTION_ANALYSIS: '/insights/distractions',
  GROOT_AI: '/groot',
  PROFILE: '/profile',
  EDIT_PROFILE: '/profile/edit',
  NOTIFICATIONS: '/settings/notifications',
  DATA_AI: '/settings/data-ai',
  EXPORT: '/export',
  ABOUT: '/about',
  DESIGN_SYSTEM: '/design-system',
} as const;
