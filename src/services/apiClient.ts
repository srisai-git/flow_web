import axios, { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL, AUTH_EVENTS, STORAGE_KEYS } from '@/utils';

export interface ApiErrorOptions {
  statusCode?: number;
  code?: string;
  isNetworkError?: boolean;
  details?: unknown;
}

export class ApiError extends Error {
  statusCode?: number;
  code?: string;
  isNetworkError: boolean;
  details?: unknown;

  constructor(message: string, options: ApiErrorOptions = {}) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.isNetworkError = options.isNetworkError ?? false;
    this.details = options.details;
  }
}

const AUTH_PUBLIC_PATHS = [
  'login.php',
  'register.php',
  'auth/login.php',
  'auth/signup.php',
  'auth/reset_password.php',
];

function isPublicAuthRequest(url?: string): boolean {
  if (!url) return false;
  const cleanUrl = url.split('?')[0].replace(/^\/+/, '').toLowerCase();
  return AUTH_PUBLIC_PATHS.some((path) => cleanUrl.endsWith(path));
}

function hasStoredSession(): boolean {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEYS.SESSION));
  } catch {
    return false;
  }
}

function dispatchSessionExpired(reason: string): void {
  if (typeof window === 'undefined') return;
  if (!hasStoredSession()) return;
  window.dispatchEvent(
    new CustomEvent(AUTH_EVENTS.SESSION_EXPIRED, {
      detail: { message: reason },
    }),
  );
}

function extractBackendMessage(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const record = data as Record<string, unknown>;
  if (typeof record.message === 'string' && record.message.trim().length > 0) {
    return record.message.trim();
  }
  if (typeof record.error === 'string' && record.error.trim().length > 0) {
    return record.error.trim();
  }
  return undefined;
}

export function isBackendFailurePayload(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const record = data as Record<string, unknown>;
  if (record.status === false || record.success === false) {
    return true;
  }
  if (typeof record.status === 'string') {
    const normalized = record.status.trim().toLowerCase();
    return normalized === 'error' || normalized === 'fail' || normalized === 'false';
  }
  return false;
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof ApiError) {
    return error.message || fallback;
  }
  if (error instanceof Error) {
    return error.message || fallback;
  }
  if (typeof error === 'string' && error.trim().length > 0) {
    return error;
  }
  return fallback;
}

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/`,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const headers = AxiosHeaders.from(config.headers);

    if (config.data instanceof FormData) {
      headers.delete('Content-Type');
    } else if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    try {
      const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }

    config.headers = headers;
    return config;
  },
  (error: unknown) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => {
    if (isBackendFailurePayload(response.data)) {
      const message =
        extractBackendMessage(response.data) || 'The server could not complete your request.';
      const url = response.config.url;

      if (
        !isPublicAuthRequest(url) &&
        /session.*expired|unauthorized|invalid.*token|user\s+not\s+found/i.test(message)
      ) {
        dispatchSessionExpired(message);
      }

      return Promise.reject(
        new ApiError(message, {
          statusCode: response.status,
          code: 'API_ERROR',
          details: response.data,
        }),
      );
    }

    return response;
  },
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const axiosErr = error as AxiosError<unknown>;
      const statusCode = axiosErr.response?.status;
      const url = axiosErr.config?.url;
      const backendMsg = extractBackendMessage(axiosErr.response?.data);

      if (!axiosErr.response) {
        const isTimeout = axiosErr.code === 'ECONNABORTED';
        const message = isTimeout
          ? 'Request timed out while waiting for the FocusFlow server.'
          : 'Unable to connect to the FocusFlow server. Please verify Apache/MySQL is running.';
        return Promise.reject(
          new ApiError(message, {
            code: axiosErr.code || 'NETWORK_ERROR',
            isNetworkError: true,
          }),
        );
      }

      if (!isPublicAuthRequest(url)) {
        if (statusCode === 401) {
          dispatchSessionExpired(backendMsg || 'Your session has expired. Please sign in again.');
        } else if (statusCode === 404 && backendMsg && /user\s+not\s+found/i.test(backendMsg)) {
          dispatchSessionExpired(backendMsg);
        }
      }

      const message =
        backendMsg ||
        (statusCode === 401
          ? 'Authentication failed. Please check your credentials.'
          : statusCode === 403
            ? 'You do not have permission to perform this action.'
            : statusCode === 404
              ? 'Requested endpoint or record was not found.'
              : statusCode === 409
                ? 'This email or record already exists.'
                : statusCode && statusCode >= 500
                ? 'Server error occurred while processing your request.'
                : axiosErr.message || 'Request failed.');

      return Promise.reject(
        new ApiError(message, {
          statusCode,
          code: axiosErr.code,
          details: axiosErr.response.data,
        }),
      );
    }

    return Promise.reject(
      new ApiError(getErrorMessage(error), {
        code: 'UNKNOWN_ERROR',
      }),
    );
  },
);
