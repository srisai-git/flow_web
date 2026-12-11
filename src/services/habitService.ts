import type {
  CreateHabitRequest,
  DeleteHabitRequest,
  HabitActionResponse,
  HabitItem,
  HabitsResponse,
  HabitUserStats,
  StreakResponse,
  ToggleHabitRequest,
  UpdateStreakRequest,
} from '@/types';
import { getLocalClientDate } from '@/utils';
import { apiClient } from './apiClient';

function toBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') return value === '1' || value.toLowerCase() === 'true';
  return false;
}

function normalizeHabit(raw: HabitItem): HabitItem {
  return {
    ...raw,
    id: Number(raw.id),
    user_id: Number(raw.user_id),
    streak_count: Number(raw.streak_count ?? 0),
    longest_streak: Number(raw.longest_streak ?? 0),
    total_completions: Number(raw.total_completions ?? 0),
    is_completed_today: toBoolean(raw.is_completed_today),
  };
}

const DEFAULT_HABIT_STATS: HabitUserStats = {
  total_habits_completed: 0,
  total_focus_minutes: 0,
  current_streak_days: 0,
  longest_streak_days: 0,
  avg_consistency_percent: 0,
  weekly_chart_data: [],
  monthly_chart_data: [],
};

export const habitService = {
  async getHabits(userId: number): Promise<{ habits: HabitItem[]; userStats: HabitUserStats }> {
    const { data } = await apiClient.get<HabitsResponse>('habits.php', {
      params: { user_id: userId },
    });
    return {
      habits: Array.isArray(data.data) ? data.data.map(normalizeHabit) : [],
      userStats: data.user_stats ?? DEFAULT_HABIT_STATS,
    };
  },

  async createHabit(payload: Omit<CreateHabitRequest, 'action'>): Promise<HabitActionResponse> {
    const { data } = await apiClient.post<HabitActionResponse>('habits.php', {
      ...payload,
      action: 'create',
    });
    return data;
  },

  async toggleHabit(payload: Omit<ToggleHabitRequest, 'action'>): Promise<HabitActionResponse> {
    const { data } = await apiClient.post<HabitActionResponse>('habits.php', {
      ...payload,
      id: payload.id ?? payload.habit_id,
      habit_id: payload.habit_id,
      action: 'toggle',
    });
    return {
      ...data,
      is_completed:
        data.is_completed !== undefined ? toBoolean(data.is_completed) : undefined,
      streak_count: data.streak_count !== undefined ? Number(data.streak_count) : undefined,
    };
  },

  async deleteHabit(payload: Omit<DeleteHabitRequest, 'action'>): Promise<HabitActionResponse> {
    const { data } = await apiClient.post<HabitActionResponse>('habits.php', {
      ...payload,
      id: payload.id ?? payload.habit_id,
      habit_id: payload.habit_id,
      action: 'delete',
    });
    return data;
  },

  async getStreak(userId: number): Promise<StreakResponse> {
    const { data } = await apiClient.get<StreakResponse>('streaks.php', {
      params: { user_id: userId, client_date: getLocalClientDate() },
    });
    return data;
  },

  async updateStreak(payload: UpdateStreakRequest): Promise<StreakResponse> {
    const { data } = await apiClient.post<StreakResponse>('streaks.php', payload);
    return data;
  },
};
