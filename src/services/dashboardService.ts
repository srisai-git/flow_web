import type {
  DashboardData,
  DashboardResponse,
  HabitItem,
  HealthCheckResponse,
  TaskItem,
} from '@/types';
import { getLocalClientDate, resolveImageUrl } from '@/utils';
import { apiClient } from './apiClient';

function toBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') return value === '1' || value.toLowerCase() === 'true';
  return false;
}

function normalizeTask(raw: TaskItem): TaskItem {
  return {
    ...raw,
    id: Number(raw.id),
    user_id: Number(raw.user_id),
    is_completed: toBoolean(raw.is_completed),
  };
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

function normalizeDashboard(res: DashboardResponse): DashboardResponse {
  const payload: DashboardData | undefined = res.data;
  if (!payload) {
    return res;
  }

  const rawAvatar =
    payload.avatar_url ||
    payload.avatar ||
    payload.user_avatar ||
    payload.user?.avatar_url ||
    payload.user?.avatar;
  const resolvedAvatar = resolveImageUrl(rawAvatar);

  const priorityTasks = Array.isArray(payload.priority_tasks)
    ? payload.priority_tasks.map(normalizeTask)
    : undefined;
  const habits = Array.isArray(payload.habits) ? payload.habits.map(normalizeHabit) : undefined;

  return {
    ...res,
    data: {
      ...payload,
      focus_minutes_today: Number(payload.focus_minutes_today ?? payload.today_focus_minutes ?? 0),
      focus_goal_minutes: Number(
        payload.focus_goal_minutes ?? payload.daily_focus_goal_minutes ?? 240,
      ),
      pending_task_count: Number(payload.pending_task_count ?? 0),
      completed_task_count: Number(payload.completed_task_count ?? payload.tasks_completed ?? 0),
      streak_days: Number(payload.streak_days ?? payload.current_streak ?? 0),
      current_streak: Number(payload.current_streak ?? payload.streak_days ?? 0),
      longest_streak: Number(payload.longest_streak ?? 0),
      consistency_score: Number(payload.consistency_score ?? 0),
      trees_grown: Number(payload.trees_grown ?? payload.total_sessions_completed ?? 0),
      trees_withered: Number(payload.trees_withered ?? 0),
      stems_count: Number(payload.stems_count ?? 0),
      branches_count: Number(payload.branches_count ?? 0),
      leaves_count: Number(payload.leaves_count ?? 0),
      fruits_count: Number(payload.fruits_count ?? 0),
      today_focus_minutes: Number(payload.today_focus_minutes ?? payload.focus_minutes_today ?? 0),
      today_tree_stage: Number(payload.today_tree_stage ?? 0),
      today_tree_stage_label:
        typeof payload.today_tree_stage_label === 'string'
          ? payload.today_tree_stage_label
          : 'Ready to Sprout',
      today_stems_count: Number(payload.today_stems_count ?? 0),
      today_branches_count: Number(payload.today_branches_count ?? 0),
      today_leaves_count: Number(payload.today_leaves_count ?? 0),
      today_fruits_count: Number(payload.today_fruits_count ?? 0),
      today_withered_count: Number(payload.today_withered_count ?? 0),
      daily_forest: Array.isArray(payload.daily_forest) ? payload.daily_forest : [],
      total_completed_minutes: Number(
        payload.total_completed_minutes ?? payload.total_focus_minutes ?? 0,
      ),
      stem_segments: Number(payload.stem_segments ?? 0),
      leaf_clusters: Number(payload.leaf_clusters ?? 0),
      withered_count: Number(payload.withered_count ?? payload.trees_withered ?? 0),
      total_sessions_completed: Number(payload.total_sessions_completed ?? 0),
      active_focus_days: Number(payload.active_focus_days ?? 0),
      total_habits_completed: Number(payload.total_habits_completed ?? 0),
      total_focus_minutes: Number(payload.total_focus_minutes ?? 0),
      priority_tasks: priorityTasks,
      habits,
      avatar_url: resolvedAvatar || payload.avatar_url,
      user_avatar: resolvedAvatar || payload.user_avatar,
      user: payload.user
        ? {
            ...payload.user,
            id: Number(payload.user.id),
            avatar_url:
              resolveImageUrl(payload.user.avatar_url || payload.user.avatar) ||
              payload.user.avatar_url,
          }
        : undefined,
    },
  };
}

export const dashboardService = {
  async getHealth(): Promise<HealthCheckResponse> {
    const { data } = await apiClient.get<HealthCheckResponse>('health.php');
    return data;
  },

  async getDashboard(userId: number): Promise<DashboardResponse> {
    const { data } = await apiClient.get<DashboardResponse>('get_dashboard.php', {
      params: { user_id: userId, client_date: getLocalClientDate() },
    });
    return normalizeDashboard(data);
  },
};
