import { createContext } from 'react';

export type TimerMode = 'focus' | 'short_break' | 'long_break';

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
  selectedTaskId: string;
  isSavingSession: boolean;
  distractionPrompt: { open: boolean; reason: string };
  setStrictMode: (val: boolean) => void;
  setSoundEnabled: (val: boolean) => void;
  setSelectedTaskId: (id: string) => void;
  dismissDistractionPrompt: () => void;
  switchMode: (nextMode: TimerMode) => boolean;
  startPause: () => void;
  reset: (forceAbandon?: boolean) => Promise<void>;
  completeNow: () => Promise<void>;
  selectFocusPreset: (mins: number) => void;
  updateDurations: (focus: number, shortBreak: number, longBreak: number) => void;
}

export const TimerContext = createContext<TimerContextValue | undefined>(undefined);
