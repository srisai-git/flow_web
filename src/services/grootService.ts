import type { GrootAskRequest, GrootResponse } from '@/types';
import { apiClient } from './apiClient';

export const grootService = {
  async askGroot(
    payload: GrootAskRequest,
    options?: { signal?: AbortSignal },
  ): Promise<GrootResponse> {
    const text = payload.prompt ?? payload.message ?? '';
    const { data } = await apiClient.post<GrootResponse>(
      'ask_groot.php',
      {
        user_id: payload.user_id,
        prompt: text,
        message: text,
        history: payload.history ?? [],
      },
      {
        timeout: 45000,
        signal: options?.signal,
      },
    );
    return data;
  },
};
