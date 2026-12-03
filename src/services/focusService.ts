import type {
  DistractionLogItem,
  DistractionsResponse,
  FocusSessionRecord,
  LogDistractionRequest,
  LogDistractionResponse,
  LogSessionRequest,
  LogSessionResponse,
  SessionsResponse,
} from '@/types';
import { apiClient } from './apiClient';

function normalizeSession(raw: FocusSessionRecord): FocusSessionRecord {
  return {
    ...raw,
    id: Number(raw.id),
    user_id: Number(raw.user_id),
    task_id: raw.task_id != null ? Number(raw.task_id) : null,
    duration_minutes: Number(raw.duration_minutes ?? 0),
  };
}

function normalizeDistraction(raw: DistractionLogItem): DistractionLogItem {
  return {
    ...raw,
    id: Number(raw.id),
    user_id: Number(raw.user_id),
    duration_seconds: Number(raw.duration_seconds ?? 0),
  };
}

export const focusService = {
  async logSession(payload: LogSessionRequest): Promise<LogSessionResponse> {
    const { data } = await apiClient.post<LogSessionResponse>('log_session.php', payload);
    return data;
  },

  async getRecentSessions(userId: number, limit = 20): Promise<FocusSessionRecord[]> {
    const { data } = await apiClient.get<SessionsResponse>('log_session.php', {
      params: { user_id: userId, limit },
    });
    const list = data.data ?? data.sessions ?? [];
    return list.map(normalizeSession);
  },

  async getSessions(userId: number, limit = 50): Promise<FocusSessionRecord[]> {
    const { data } = await apiClient.get<SessionsResponse>('focus/get_sessions.php', {
      params: { user_id: userId, limit },
    });
    const list = data.data ?? data.sessions ?? [];
    return list.map(normalizeSession);
  },

  async logDistraction(payload: LogDistractionRequest): Promise<LogDistractionResponse> {
    const { data } = await apiClient.post<LogDistractionResponse>('distractions.php', {
      category: 'Other',
      duration_seconds: 0,
      ...payload,
    });
    return data;
  },

  async getDistractions(userId: number, limit = 50): Promise<DistractionLogItem[]> {
    const { data } = await apiClient.get<DistractionsResponse>('distractions.php', {
      params: { user_id: userId, limit },
    });
    return Array.isArray(data.data) ? data.data.map(normalizeDistraction) : [];
  },
};
