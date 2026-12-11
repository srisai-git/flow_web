export const APP_NAME = import.meta.env.VITE_APP_NAME || 'FocusFlow';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

export const BACKEND_TARGET = (
  import.meta.env.VITE_BACKEND_TARGET || 'http://localhost/flow_backend'
).replace(/\/+$/, '');

export const STORAGE_KEYS = {
  SESSION: 'focusflow_user_session',
  THEME: 'focusflow_theme_mode',
  TOKEN: 'focusflow_auth_token',
  SMART_MID_BREAKS: 'focusflow_smart_mid_breaks_enabled',
} as const;

export const AUTH_EVENTS = {
  SESSION_EXPIRED: 'ff:session-expired',
} as const;
