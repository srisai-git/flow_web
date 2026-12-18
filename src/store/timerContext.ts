import { createContext } from 'react';
import type { DailyForestTree } from '@/types';
import type { SmartBreakPrompt } from '@/utils';

export type TimerMode = 'focus' | 'short_break' | 'long_break';

export interface LiveFocusStats {
  consistency_score: number;
  trees_grown: number;
  trees_withered: number;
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
  current_streak: number;
  longest_streak: number;
  total_sessions_completed: number;
  active_focus_days: number;
}

export interface TimerContextValue {
  mode: TimerMode;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  totalSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  strictMode: boolean;
  soundEnabled: boolean;
  smartMidBreaksEnabled: boolean;
  extensionConnected: boolean;
  hasSessionViolation: boolean;
  violationReason: string | null;
  selectedActivity: string;
  selectedTaskId: string;
  isSavingSession: boolean;
  distractionPrompt: { open: boolean; reason: string };
  smartBreakPrompt: SmartBreakPrompt | null;
  isMidBreakActive: boolean;
  midBreakRemainingSeconds: number;
  latestFocusStats: LiveFocusStats | null;
  setStrictMode: (val: boolean) => void;
  setSoundEnabled: (val: boolean) => void;
  setSmartMidBreaksEnabled: (val: boolean) => void;
  setSelectedActivity: (activity: string) => void;
  setSelectedTaskId: (id: string) => void;
  dismissDistractionPrompt: () => void;
  takeMidBreak: () => void;
  dismissSmartBreakPrompt: () => void;
  resumeFromMidBreak: () => void;
  requestSmartBreakNow: () => void;
  switchMode: (nextMode: TimerMode) => boolean;
  startPause: () => void;
  reset: (forceAbandon?: boolean) => Promise<void>;
  completeNow: () => Promise<void>;
  selectFocusPreset: (mins: number) => void;
  updateDurations: (focus: number, shortBreak: number, longBreak: number) => void;
}

export const TimerContext = createContext<TimerContextValue | undefined>(undefined);
