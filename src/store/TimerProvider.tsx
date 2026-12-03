import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth, useToast } from '@/hooks';
import { focusService, getErrorMessage } from '@/services';
import { TimerContext, type TimerMode } from './timerContext';

function toSqlDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function playCompletionTone(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.65);
  } catch {
    // Ignore audio restrictions
  }
}

export function TimerProvider({ children }: { children: ReactNode }) {
  const { user, preferences } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const [focusMinutes, setFocusMinutes] = useState<number>(
    () => Number(preferences?.preferred_focus_duration || 25),
  );
  const [shortBreakMinutes, setShortBreakMinutes] = useState<number>(
    () => Number(preferences?.short_break_duration || 5),
  );
  const [longBreakMinutes, setLongBreakMinutes] = useState<number>(
    () => Number(preferences?.long_break_duration || 15),
  );
  const [mode, setMode] = useState<TimerMode>('focus');
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    () => Number(preferences?.preferred_focus_duration || 25) * 60,
  );
  const [isRunning, setIsRunning] = useState(false);
  const [strictMode, setStrictMode] = useState<boolean>(
    () => Boolean(preferences?.strict_mode_default),
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [isSavingSession, setIsSavingSession] = useState(false);
  const [distractionPrompt, setDistractionPrompt] = useState<{ open: boolean; reason: string }>({
    open: false,
    reason: '',
  });

  const endTimeMsRef = useRef<number | null>(null);
  const startedAtRef = useRef<Date | null>(null);
  const sessionUuidRef = useRef<string>(crypto.randomUUID());
  const blurStartRef = useRef<number | null>(null);

  const totalSeconds =
    mode === 'focus'
      ? focusMinutes * 60
      : mode === 'short_break'
        ? shortBreakMinutes * 60
        : longBreakMinutes * 60;

  const persistSession = useCallback(
    async (status: 'completed' | 'abandoned', customDurationMins?: number) => {
      if (!userId) return;
      const plannedMins = Math.max(1, Math.round(totalSeconds / 60));
      const elapsedMins = Math.max(1, Math.round((totalSeconds - remainingSeconds) / 60));
      const durationMinutes =
        customDurationMins ?? (status === 'completed' ? plannedMins : elapsedMins);
      const completedAt = new Date();
      const startedAt =
        startedAtRef.current ?? new Date(completedAt.getTime() - durationMinutes * 60_000);
      const taskIdNum = selectedTaskId ? Number(selectedTaskId) : null;

      setIsSavingSession(true);
      try {
        await focusService.logSession({
          user_id: userId,
          duration_minutes: durationMinutes,
          session_type: mode === 'focus' ? 'pomodoro' : mode,
          task_id: taskIdNum,
          tag: mode === 'focus' ? 'Deep Work' : 'Break',
          status,
          started_at: toSqlDateTime(startedAt),
          completed_at: toSqlDateTime(completedAt),
          session_uuid: sessionUuidRef.current,
        });

        window.dispatchEvent(new Event('ff:workspace-updated'));
        showToast({
          variant: status === 'completed' ? 'success' : 'info',
          title: status === 'completed' ? 'Session logged' : 'Session recorded as abandoned',
          description: `${durationMinutes} min ${mode.replace('_', ' ')} saved to your history.`,
        });
      } catch (err) {
        showToast({
          variant: 'error',
          title: 'Could not save session',
          description: getErrorMessage(err),
        });
      } finally {
        setIsSavingSession(false);
        startedAtRef.current = null;
        sessionUuidRef.current = crypto.randomUUID();
      }
    },
    [mode, remainingSeconds, selectedTaskId, showToast, totalSeconds, userId],
  );

  // Wall-clock tick so switching tabs or routes never pauses or drifts the timer
  useEffect(() => {
    if (!isRunning) return;
    if (endTimeMsRef.current === null) {
      endTimeMsRef.current = Date.now() + remainingSeconds * 1000;
    }

    const syncClock = () => {
      if (endTimeMsRef.current === null) return;
      const secsLeft = Math.ceil((endTimeMsRef.current - Date.now()) / 1000);
      if (secsLeft <= 0) {
        endTimeMsRef.current = null;
        setIsRunning(false);
        setRemainingSeconds(totalSeconds);
        if (soundEnabled) playCompletionTone();
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('FocusFlow Timer Complete', {
            body:
              mode === 'focus'
                ? 'Great deep work sprint! Time for a short break.'
                : 'Break complete! Ready for your next focus block.',
          });
        }
        void persistSession('completed');
      } else {
        setRemainingSeconds(secsLeft);
      }
    };

    const interval = window.setInterval(syncClock, 500);
    return () => window.clearInterval(interval);
  }, [isRunning, mode, persistSession, remainingSeconds, soundEnabled, totalSeconds]);

  // Strict Focus tab-switch monitor (logs distraction without stopping the timer)
  useEffect(() => {
    if (!strictMode || !isRunning || mode !== 'focus') return;

    const handleVisibility = () => {
      if (document.hidden) {
        blurStartRef.current = Date.now();
      } else if (blurStartRef.current !== null) {
        const awaySec = Math.round((Date.now() - blurStartRef.current) / 1000);
        blurStartRef.current = null;
        if (awaySec >= 3) {
          setDistractionPrompt({
            open: true,
            reason: `Left FocusFlow tab for ${awaySec}s during strict focus`,
          });
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isRunning, mode, strictMode]);

  const switchMode = useCallback(
    (nextMode: TimerMode) => {
      if (isRunning) {
        showToast({
          variant: 'warning',
          title: 'Timer is running',
          description: 'Pause or reset the active session before switching modes.',
        });
        return false;
      }
      setMode(nextMode);
      const nextSecs =
        (nextMode === 'focus'
          ? focusMinutes
          : nextMode === 'short_break'
            ? shortBreakMinutes
            : longBreakMinutes) * 60;
      setRemainingSeconds(nextSecs);
      endTimeMsRef.current = null;
      startedAtRef.current = null;
      return true;
    },
    [focusMinutes, isRunning, longBreakMinutes, shortBreakMinutes, showToast],
  );

  const startPause = useCallback(() => {
    if (!isRunning) {
      if (!startedAtRef.current) {
        startedAtRef.current = new Date();
        sessionUuidRef.current = crypto.randomUUID();
      }
      endTimeMsRef.current = Date.now() + remainingSeconds * 1000;
      setIsRunning(true);
    } else {
      if (endTimeMsRef.current !== null) {
        setRemainingSeconds(Math.max(0, Math.ceil((endTimeMsRef.current - Date.now()) / 1000)));
      }
      endTimeMsRef.current = null;
      setIsRunning(false);
    }
  }, [isRunning, remainingSeconds]);

  const reset = useCallback(
    async (forceAbandon = false) => {
      const elapsedSeconds = totalSeconds - remainingSeconds;
      endTimeMsRef.current = null;
      setIsRunning(false);
      if (forceAbandon && mode === 'focus' && elapsedSeconds >= 60) {
        await persistSession('abandoned', Math.max(1, Math.round(elapsedSeconds / 60)));
      }
      setRemainingSeconds(totalSeconds);
      startedAtRef.current = null;
    },
    [mode, persistSession, remainingSeconds, totalSeconds],
  );

  const completeNow = useCallback(async () => {
    const elapsedSeconds = totalSeconds - remainingSeconds;
    if (elapsedSeconds < 60 && mode === 'focus') {
      showToast({
        variant: 'warning',
        title: 'Sprint too short',
        description: 'Focus for at least 1 minute before logging a completed session.',
      });
      return;
    }
    endTimeMsRef.current = null;
    setIsRunning(false);
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    await persistSession('completed', mins);
    setRemainingSeconds(totalSeconds);
  }, [mode, persistSession, remainingSeconds, showToast, totalSeconds]);

  const selectFocusPreset = useCallback(
    (mins: number) => {
      if (isRunning) return;
      setFocusMinutes(mins);
      if (mode === 'focus') {
        setRemainingSeconds(mins * 60);
      }
    },
    [isRunning, mode],
  );

  const updateDurations = useCallback(
    (focus: number, shortBreak: number, longBreak: number) => {
      setFocusMinutes(focus);
      setShortBreakMinutes(shortBreak);
      setLongBreakMinutes(longBreak);
      if (!isRunning) {
        setRemainingSeconds(
          (mode === 'focus' ? focus : mode === 'short_break' ? shortBreak : longBreak) * 60,
        );
      }
    },
    [isRunning, mode],
  );

  const dismissDistractionPrompt = useCallback(() => {
    setDistractionPrompt({ open: false, reason: '' });
  }, []);

  return (
    <TimerContext.Provider
      value={{
        mode,
        focusMinutes,
        shortBreakMinutes,
        longBreakMinutes,
        totalSeconds,
        remainingSeconds,
        isRunning,
        strictMode,
        soundEnabled,
        selectedTaskId,
        isSavingSession,
        distractionPrompt,
        setStrictMode,
        setSoundEnabled,
        setSelectedTaskId,
        dismissDistractionPrompt,
        switchMode,
        startPause,
        reset,
        completeNow,
        selectFocusPreset,
        updateDurations,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}
