import { API_BASE_URL, APP_NAME } from '@/utils';

export function useAppConfig() {
  return {
    appName: APP_NAME,
    apiBaseUrl: API_BASE_URL,
  };
}
