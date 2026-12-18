import type {
  AppSettings,
  DailyForestTree,
  DistractionLogItem,
  FocusSessionRecord,
  GrootAction,
  GrootHistoryMessage,
  HabitItem,
  StreakData,
  TaskItem,
  TaskPriority,
  UserPreferences,
  UserProfile,
  WeeklyChartBar,
} from './domain';

export interface ApiResponse<T = unknown> {
  status: boolean | string;
  success?: boolean;
  message?: string;
  data?: T;
}

export interface HealthCheckResponse {
  status: 'healthy' | 'degraded';
  timestamp: string;
  checks: {
    database?: {
      status: 'up' | 'down';
      type?: string;
      error?: string;
    };
    groot_ai?: {
      status: 'up' | 'down';
      endpoint?: string;
    };
  };
  latency_ms?: number;
}

// ---------- Auth ----------

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface ResetPasswordRequest {
  email: string;
  new_password: string;
}

export interface AuthResponse {
  status: boolean | string;
  success?: boolean;
  message: string;
  token?: string;
  user_id?: number | string;
  user?: UserProfile;
  preferences?: UserPreferences;
  daily_focus_goal?: number;
  daily_focus_goal_minutes?: number;
  avatar?: string;
  avatar_url?: string;
}

// ---------- Dashboard ----------

export interface DashboardData {
  user?: UserProfile;
  user_name?: string;
  user_avatar?: string;
  name?: string;
  avatar?: string;
  avatar_url?: string;
  focus_minutes_today?: number;
  focus_goal_minutes?: number;
  pending_task_count?: number;
  completed_task_count?: number;
  streak_days?: number;
  total_habits_completed?: number;
  priority_tasks?: TaskItem[];
  daily_focus_goal?: number;
  daily_focus_goal_minutes?: number;
  today_focus_minutes?: number;
  total_focus_minutes?: number;
  current_streak?: number;
  longest_streak?: number;
  consistency_score?: number;
  trees_grown?: number;
  trees_withered?: number;
  total_completed_minutes?: number;
  stem_segments?: number;
  leaf_clusters?: number;
  stems_count?: number;
  branches_count?: number;
  leaves_count?: number;
  fruits_count?: number;
  withered_count?: number;
  today_tree_stage?: number;
  today_tree_stage_label?: string;
  today_stems_count?: number;
  today_branches_count?: number;
  today_leaves_count?: number;
  today_fruits_count?: number;
  today_withered_count?: number;
  daily_forest?: DailyForestTree[];
  total_sessions_completed?: number;
  active_focus_days?: number;
  first_focus_date?: string | null;
  tasks_total?: number;
  tasks_completed?: number;
  pending_tasks?: TaskItem[];
  recent_tasks?: TaskItem[];
  habits?: HabitItem[];
  weekly_focus?: WeeklyChartBar[];
  preferences?: UserPreferences;
  quote?: string;
  [key: string]: unknown;
}

export interface DashboardResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  data?: DashboardData;
  user?: UserProfile;
  today_focus_minutes?: number;
  daily_focus_goal_minutes?: number;
  current_streak?: number;
  tasks_completed?: number;
  tasks_total?: number;
  [key: string]: unknown;
}

// ---------- Tasks ----------

export interface TasksResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  data?: TaskItem[];
  tasks?: TaskItem[];
  task?: TaskItem;
}

export interface CreateTaskRequest {
  action?: 'create';
  user_id: number;
  title: string;
  description?: string;
  category?: string;
  priority?: TaskPriority;
  due_date?: string;
  scheduled_time?: string | null;
  deadline_timestamp?: number | null;
}

export interface UpdateTaskRequest {
  action?: 'update';
  user_id: number;
  task_id: number;
  id?: number;
  title?: string;
  description?: string;
  category?: string;
  priority?: TaskPriority;
  due_date?: string;
  scheduled_time?: string | null;
  deadline_timestamp?: number | null;
  is_completed?: boolean | number;
}

export interface ToggleTaskRequest {
  action: 'toggle';
  user_id: number;
  task_id: number;
  id?: number;
  is_completed?: boolean | number;
}

export interface DeleteTaskRequest {
  action?: 'delete';
  user_id: number;
  task_id: number;
  id?: number;
}

export interface TaskActionResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  task_id?: number;
  id?: number;
  is_completed?: boolean | number;
  data?: TaskItem;
  task?: TaskItem;
}

export interface TaskBreakdownRequest {
  task_title: string;
  title?: string;
}

export interface TaskBreakdownResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  task?: string;
  subtasks: string[];
}

// ---------- Habits & Streaks ----------

export interface HabitUserStats {
  total_habits_completed: number;
  total_focus_minutes: number;
  current_streak_days: number;
  longest_streak_days: number;
  avg_consistency_percent: number;
  weekly_chart_data: WeeklyChartBar[];
  monthly_chart_data: WeeklyChartBar[];
}

export interface HabitsResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  data: HabitItem[];
  user_stats?: HabitUserStats;
}

export interface CreateHabitRequest {
  action: 'create';
  user_id: number;
  title: string;
  icon?: string;
  frequency?: string;
}

export interface ToggleHabitRequest {
  action?: 'toggle';
  user_id: number;
  habit_id: number;
  id?: number;
}

export interface DeleteHabitRequest {
  action: 'delete';
  user_id: number;
  habit_id: number;
  id?: number;
}

export interface HabitActionResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  habit_id?: number;
  id?: number;
  is_completed?: boolean | number;
  streak_count?: number;
  data?: HabitItem;
}

export interface StreakResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  data?: StreakData;
}

export interface UpdateStreakRequest {
  user_id: number;
  streak_count: number;
}

// ---------- Focus Sessions & Distractions ----------

export interface LogSessionRequest {
  user_id: number;
  duration_minutes: number;
  session_type?: string;
  task_id?: number | null;
  tag?: string;
  activity_type?: string;
  platform_source?: string;
  status_reason?: string | null;
  status?: 'completed' | 'abandoned' | 'incomplete';
  started_at?: string;
  completed_at?: string;
  client_date?: string;
  session_uuid?: string;
  tree_status?: 'grown' | 'withered';
  tree_type?: string;
}

export interface LogSessionResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  session_id?: number;
  activity?: string;
  activity_type?: string;
  platform_source?: string;
  status_reason?: string | null;
  duration_minutes?: number;
  today_total_minutes?: number;
  consistency_score?: number;
  trees_grown?: number;
  trees_withered?: number;
  stems_count?: number;
  branches_count?: number;
  leaves_count?: number;
  fruits_count?: number;
  today_focus_minutes?: number;
  today_tree_stage?: number;
  today_tree_stage_label?: string;
  today_stems_count?: number;
  today_branches_count?: number;
  today_leaves_count?: number;
  today_fruits_count?: number;
  today_withered_count?: number;
  daily_forest?: DailyForestTree[];
  total_completed_minutes?: number;
  stem_segments?: number;
  leaf_clusters?: number;
  withered_count?: number;
  tree_status?: string;
  current_streak?: number;
  longest_streak?: number;
  total_sessions?: number;
  active_focus_days?: number;
}

export interface SessionsResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  data?: FocusSessionRecord[];
  sessions?: FocusSessionRecord[];
}

export interface LogDistractionRequest {
  user_id: number;
  reason: string;
  category?: string;
  duration_seconds?: number;
}

export interface LogDistractionResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  id?: number;
}

export interface DistractionsResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  data?: DistractionLogItem[];
}

// ---------- Insights ----------

export interface InsightsDailyBar {
  date: string;
  day: string;
  focus_minutes: number;
}

export interface InsightsHourlyBar {
  hour: string;
  minutes: number;
}

export interface InsightsData {
  total_focus_minutes?: number;
  today_focus_minutes?: number;
  week_focus_minutes?: number;
  weekly_focus_minutes?: number;
  daily_focus_goal_minutes?: number;
  daily_goal_progress_percent?: number;
  daily_average_minutes?: number;
  focus_score?: number;
  productivity_score?: number;
  current_streak?: number;
  current_streak_days?: number;
  longest_streak?: number;
  longest_streak_days?: number;
  total_sessions?: number;
  best_window?: string;
  tasks_completed?: number;
  tasks_pending?: number;
  completion_rate?: number;
  tasks_summary?: {
    total_tasks: number;
    pending_tasks: number;
    completed_tasks: number;
    completion_rate_percent: number;
  };
  daily_chart_data?: InsightsDailyBar[];
  hourly_focus_data?: InsightsHourlyBar[];
  distractions_summary?: {
    total_events: number;
    per_session_rate: number;
    top_category: string;
    categories: Array<{ category: string; count: number; percent: number }>;
  };
  monthly_summary?: {
    four_week_focus_hours: number;
    four_week_tasks_done: number;
    active_days_count: number;
    weekly_active_days: Array<{ week_label: string; active_days: number }>;
  };
  habits_completed?: number;
  total_distractions?: number;
  weekly_breakdown?: WeeklyChartBar[];
  category_breakdown?: Array<{ category: string; count?: number; minutes?: number; percentage?: number }>;
  peak_hours?: Array<{ hour: number | string; minutes: number }>;
  ai_summary?: string;
  recommendations?: string[];
  [key: string]: unknown;
}

export interface InsightsResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  data?: InsightsData;
}

// ---------- Groot AI ----------

export interface GrootAskRequest {
  user_id: number;
  prompt?: string;
  message?: string;
  history?: GrootHistoryMessage[];
}

export interface GrootResponse {
  status: boolean | string;
  success?: boolean;
  reply?: string;
  insight?: string;
  response?: string;
  message?: string;
  actions?: GrootAction[];
  action?: GrootAction | null;
  timestamp?: string;
}

// ---------- Profile, Preferences & Workspace ----------

export interface ProfileResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  data?: UserProfile & Record<string, unknown>;
  user?: UserProfile;
  profile?: UserProfile;
  preferences?: UserPreferences;
  stats?: {
    total_focus_minutes?: number;
    tasks_completed?: number;
    current_streak?: number;
    longest_streak?: number;
    consistency_score?: number;
    trees_grown?: number;
    trees_withered?: number;
    total_completed_minutes?: number;
    stem_segments?: number;
    leaf_clusters?: number;
    stems_count?: number;
    branches_count?: number;
    leaves_count?: number;
    fruits_count?: number;
    withered_count?: number;
    today_focus_minutes?: number;
    today_tree_stage?: number;
    today_tree_stage_label?: string;
    today_stems_count?: number;
    today_branches_count?: number;
    today_leaves_count?: number;
    today_fruits_count?: number;
    today_withered_count?: number;
    daily_forest?: DailyForestTree[];
    total_sessions_completed?: number;
    active_focus_days?: number;
    [key: string]: unknown;
  };
  avatar?: string;
  avatar_url?: string;
  daily_focus_goal?: number;
  daily_focus_goal_minutes?: number;
  [key: string]: unknown;
}

export interface UpdateProfilePayload {
  user_id: number;
  name?: string;
  email?: string;
  bio?: string;
  avatar?: string;
  avatarFile?: File | null;
  daily_focus_goal_minutes?: number;
  preferred_focus_duration?: number;
  short_break_duration?: number;
  long_break_duration?: number;
  strict_mode_default?: number | boolean;
  notifications_enabled?: number | boolean;
  daily_reminder_enabled?: number | boolean;
  deadline_reminder_enabled?: number | boolean;
  break_reminder_enabled?: number | boolean;
  reminder_time?: string;
}

export interface SetupProfilePayload {
  user_id: number;
  name?: string;
  bio?: string;
  avatar?: string;
  profile_image?: File | null;
}

export interface UpdateAvatarPayload {
  user_id: number;
  avatar: string;
}

export interface SavePreferencesRequest extends Partial<UserPreferences> {
  user_id: number;
  primary_goal?: string;
  reminders_enabled?: number | boolean;
}

export interface PreferencesResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  preferences?: UserPreferences;
  data?: UserPreferences;
}

export interface WorkspaceData {
  user?: UserProfile;
  preferences?: UserPreferences;
  settings?: AppSettings;
  stats?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface WorkspaceResponse {
  status: boolean | string;
  success?: boolean;
  message?: string;
  data?: WorkspaceData;
  workspace?: WorkspaceData;
  settings?: AppSettings;
  preferences?: UserPreferences;
  [key: string]: unknown;
}

export interface UpdateWorkspaceSettingsRequest extends AppSettings {
  user_id: number;
}
