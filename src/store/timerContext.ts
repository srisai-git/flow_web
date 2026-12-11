import { createContext } from 'react';
import type { SmartBreakPrompt } from '@/utils';

export type TimerMode = 'focus' | 'short_break' | 'long_break';

export interface LiveFocusStats {
  consistency_score: number;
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
