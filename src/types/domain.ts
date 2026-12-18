export type UserRole = 'guest' | 'onboarding' | 'user';

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  avatar?: string;
  avatar_url?: string;
  bio?: string;
}

export interface UserPreferences {
  daily_focus_goal_minutes: number;
  preferred_focus_duration: number;
  notifications_enabled: number;
  daily_reminder_enabled: number;
  deadline_reminder_enabled: number;
  break_reminder_enabled: number;
  strict_mode_default: number;
  short_break_duration: number;
  long_break_duration: number;
  reminder_time: string;
}

export type TaskPriority = 'low' | 'medium' | 'high';

export interface TaskItem {
  id: number;
  user_id: number;
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  due_date: string;
  scheduled_time?: string | null;
  deadline_timestamp?: number | null;
  is_completed: boolean;
  created_at?: string;
}

export interface HabitItem {
  id: number;
  user_id: number;
  title: string;
  icon: string;
  frequency: string;
  streak_count: number;
  longest_streak: number;
  total_completions: number;
  is_completed_today: boolean;
}

export interface FocusSessionRecord {
  id: number;
  user_id: number;
  task_id?: number | null;
  duration_minutes: number;
  session_type: string;
  tag?: string;
  activity_type?: string;
  platform_source?: string;
  status_reason?: string | null;
  status: 'completed' | 'abandoned' | 'incomplete';
  tree_status?: 'grown' | 'withered' | string;
  tree_type?: string;
  client_date?: string;
  started_at: string;
  completed_at?: string | null;
  created_at?: string;
  task_title?: string;
  task_category?: string;
}

export interface DistractionLogItem {
  id: number;
  user_id: number;
  reason: string;
  category: string;
  duration_seconds: number;
  created_at: string;
}

export interface DailyForestTree {
  date: string;
  total_minutes: number;
  stage: number;
  stage_label: string;
  status: 'grown' | 'withered' | 'empty' | string;
  clean_sessions: number;
  withered_sessions: number;
  stems_count?: number;
  branches_count?: number;
  leaves_count?: number;
  fruits_count?: number;
}

export interface StreakData {
  user_id?: number;
  current_streak: number;
  longest_streak: number;
  consistency_score?: number;
  trees_grown?: number;
  trees_withered?: number;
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
  total_completed_minutes?: number;
  stem_segments?: number;
  leaf_clusters?: number;
  total_sessions_completed?: number;
  active_focus_days?: number;
  total_active_days?: number;
  first_focus_date?: string | null;
  last_active_date: string | null;
}

export interface AppSettings {
  theme_mode?: string;
  strict_mode_enabled?: boolean | number;
  break_duration_minutes?: number;
  focus_duration_minutes?: number;
  long_break_duration_minutes?: number;
  sound_effects_enabled?: boolean | number;
  daily_goal_minutes?: number;
}

export interface WeeklyChartBar {
  day?: string;
  label?: string;
  date?: string;
  week_label?: string;
  minutes?: number;
  hours?: number;
  completed?: number;
  completed_count?: number;
  total_count?: number;
  total_expected?: number;
  completion_rate?: number;
  value?: number;
}

export interface GrootHistoryMessage {
  role: 'user' | 'assistant' | 'model';
  content: string;
}

export interface GrootAction {
  type: string;
  title?: string;
  description?: string;
  category?: string;
  priority?: TaskPriority;
  duration_minutes?: number;
  icon?: string;
  [key: string]: unknown;
}
