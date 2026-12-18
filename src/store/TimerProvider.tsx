import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth, useToast } from '@/hooks';
import { focusService, getErrorMessage } from '@/services';
import {
  buildSmartBreakPrompt,
  getLocalClientDate,
  isEligibleSmartBreakSession,
  nextSmartBreakMarkSeconds,
  SMART_BREAK_FIRST_MARK_SECONDS,
  SMART_BREAK_SECOND_MARK_SECONDS,
  SMART_MICRO_BREAK_SECONDS,
  STORAGE_KEYS,
  type SmartBreakPrompt,
} from '@/utils';
import { getCustomBlockedSites } from '@/utils/distractingSites';
import { TimerContext, type LiveFocusStats, type TimerMode } from './timerContext';

function resolveTreeVariantByDuration(durationMinutes: number): string {
  if (durationMinutes < 15) return 'bush';
  if (durationMinutes < 30) return 'pine';
  if (durationMinutes < 45) return 'oak';
  if (durationMinutes < 60) return 'sakura';
  return 'ancient';
}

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
    // Ignore browser autoplay restrictions
  }
}

function sendWebNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // Ignore notification creation failure
    }
  }
}

function readStoredSmartBreakSetting(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SMART_MID_BREAKS);
    return raw === null ? true : raw !== 'false';
  } catch {
    return true;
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
  const [smartMidBreaksEnabled, setSmartMidBreaksEnabledState] = useState<boolean>(
    readStoredSmartBreakSetting,
  );
  const [extensionConnected, setExtensionConnected] = useState<boolean>(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.dataset.flowExtensionConnected === '1',
  );
  const [hasSessionViolation, setHasSessionViolation] = useState(false);
  const [violationReason, setViolationReason] = useState<string | null>(null);
  const [selectedActivity, setSelectedActivityState] = useState<string>('Study / Exam Prep');
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [isSavingSession, setIsSavingSession] = useState(false);
  const [distractionPrompt, setDistractionPrompt] = useState<{ open: boolean; reason: string }>({
    open: false,
    reason: '',
  });
  const [smartBreakPrompt, setSmartBreakPrompt] = useState<SmartBreakPrompt | null>(null);
  const [isMidBreakActive, setIsMidBreakActive] = useState(false);
  const [midBreakRemainingSeconds, setMidBreakRemainingSeconds] = useState(SMART_MICRO_BREAK_SECONDS);
  const [latestFocusStats, setLatestFocusStats] = useState<LiveFocusStats | null>(null);

  const endTimeMsRef = useRef<number | null>(null);
  const midBreakEndTimeMsRef = useRef<number | null>(null);
  const pausedFocusRemainingRef = useRef<number>(0);
  const startedAtRef = useRef<Date | null>(null);
  const sessionUuidRef = useRef<string>(crypto.randomUUID());
  const blurStartRef = useRef<number | null>(null);
  const hasViolationRef = useRef<boolean>(false);
  const violationReasonRef = useRef<string | null>(null);
  const suppressBlurRef = useRef<boolean>(false);
  const lastTriggeredBreakMarkRef = useRef<number>(-1);
  const deepCycleCountRef = useRef<number>(0);

  const totalSeconds =
    mode === 'focus'
      ? focusMinutes * 60
      : mode === 'short_break'
        ? shortBreakMinutes * 60
        : longBreakMinutes * 60;

  const setSmartMidBreaksEnabled = useCallback((val: boolean) => {
    setSmartMidBreaksEnabledState(val);
    if (!val) {
      setSmartBreakPrompt(null);
    }
    try {
      localStorage.setItem(STORAGE_KEYS.SMART_MID_BREAKS, String(val));
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  const setSelectedActivity = useCallback((activity: string) => {
    const clean = activity.trim();
    if (clean) {
      setSelectedActivityState(clean);
    }
  }, []);

  const clearViolation = useCallback(() => {
    hasViolationRef.current = false;
    violationReasonRef.current = null;
    setHasSessionViolation(false);
    setViolationReason(null);
  }, []);

  const triggerViolation = useCallback(
    (reason: string) => {
      if (hasViolationRef.current) return;
      hasViolationRef.current = true;
      violationReasonRef.current = reason;
      setHasSessionViolation(true);
      setViolationReason(reason);
      showToast({
        variant: 'warning',
        title: 'Strict Focus Violation',
        description:
          'Tab or window switch detected. This session will log as incomplete and will not count toward your Streak or Consistency Score.',
      });
    },
    [showToast],
  );

  const persistSession = useCallback(
    async (
      status: 'completed' | 'abandoned' | 'incomplete',
      customDurationMins?: number,
      explicitReason?: string | null,
    ) => {
      if (!userId) return;
      const plannedMins = Math.max(1, Math.round(totalSeconds / 60));
      const elapsedMins = Math.max(1, Math.round((totalSeconds - remainingSeconds) / 60));
      const durationMinutes =
        customDurationMins ?? (status === 'completed' ? plannedMins : elapsedMins);
      const completedAt = new Date();
      const startedAt =
        startedAtRef.current ?? new Date(completedAt.getTime() - durationMinutes * 60_000);
      const taskIdNum = selectedTaskId ? Number(selectedTaskId) : null;
      const effectiveReason =
        status === 'completed'
          ? null
          : explicitReason ?? violationReasonRef.current ?? 'Blocked app/tab opened';

      setIsSavingSession(true);
      try {
        const resolvedActivity =
          mode === 'focus' ? selectedActivity.trim() || 'Study / Exam Prep' : 'Break';
        const res = await focusService.logSession({
          user_id: userId,
          duration_minutes: durationMinutes,
          session_type: mode === 'focus' ? 'pomodoro' : mode,
          task_id: taskIdNum,
          tag: resolvedActivity,
          activity_type: resolvedActivity,
          platform_source: 'Web',
          status_reason: effectiveReason,
          status,
          started_at: toSqlDateTime(startedAt),
          completed_at: toSqlDateTime(completedAt),
          client_date: getLocalClientDate(completedAt),
          session_uuid: sessionUuidRef.current,
          tree_status: status === 'completed' ? 'grown' : 'withered',
          tree_type: resolveTreeVariantByDuration(durationMinutes),
        });

        if (
          res.consistency_score !== undefined ||
          res.trees_grown !== undefined ||
          res.current_streak !== undefined ||
          res.longest_streak !== undefined
        ) {
          const nextStats: LiveFocusStats = {
            consistency_score: Number(res.consistency_score ?? 0),
            trees_grown: Number(res.trees_grown ?? res.total_sessions ?? 0),
            trees_withered: Number(res.trees_withered ?? 0),
            stems_count: Number(res.stems_count ?? 0),
            branches_count: Number(res.branches_count ?? 0),
            leaves_count: Number(res.leaves_count ?? 0),
            fruits_count: Number(res.fruits_count ?? 0),
            today_focus_minutes: Number(res.today_focus_minutes ?? 0),
            today_tree_stage: Number(res.today_tree_stage ?? 0),
            today_tree_stage_label: res.today_tree_stage_label ?? 'Ready to Sprout',
            today_stems_count: Number(res.today_stems_count ?? 0),
            today_branches_count: Number(res.today_branches_count ?? 0),
            today_leaves_count: Number(res.today_leaves_count ?? 0),
            today_fruits_count: Number(res.today_fruits_count ?? 0),
            today_withered_count: Number(res.today_withered_count ?? 0),
            daily_forest: Array.isArray(res.daily_forest) ? res.daily_forest : undefined,
            total_completed_minutes: Number(res.total_completed_minutes ?? 0),
            stem_segments: Number(res.stem_segments ?? 0),
            leaf_clusters: Number(res.leaf_clusters ?? 0),
            withered_count: Number(res.withered_count ?? res.trees_withered ?? 0),
            current_streak: Number(res.current_streak ?? 0),
            longest_streak: Number(res.longest_streak ?? 0),
            total_sessions_completed: Number(res.total_sessions ?? 0),
            active_focus_days: Number(res.active_focus_days ?? 0),
          };
          setLatestFocusStats(nextStats);
          window.dispatchEvent(new CustomEvent('ff:focus-stats-updated', { detail: nextStats }));
        }

        window.dispatchEvent(new Event('ff:workspace-updated'));

        if (status === 'incomplete') {
          showToast({
            variant: 'warning',
            title: 'Your tree withered',
            description:
              'Strict Focus violation logged as incomplete — no healthy tree was added.',
          });
        } else {
          showToast({
            variant: status === 'completed' ? 'success' : 'info',
            title: status === 'completed' ? 'Session logged' : 'Session recorded as abandoned',
            description: `${durationMinutes} min ${mode.replace('_', ' ')} saved to your history.`,
          });
        }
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
        lastTriggeredBreakMarkRef.current = -1;
        deepCycleCountRef.current = 0;
        setSmartBreakPrompt(null);
        setIsMidBreakActive(false);
        clearViolation();
      }
    },
    [
      clearViolation,
      mode,
      remainingSeconds,
      selectedActivity,
      selectedTaskId,
      showToast,
      totalSeconds,
      userId,
    ],
  );

  // Wall-clock tick for main Focus countdown and 2-minute Smart Micro-Break countdown
  useEffect(() => {
    if (!isRunning) return;

    if (isMidBreakActive) {
      if (midBreakEndTimeMsRef.current === null) {
        midBreakEndTimeMsRef.current = Date.now() + midBreakRemainingSeconds * 1000;
      }

      const syncMicroBreak = () => {
        if (midBreakEndTimeMsRef.current === null) return;
        const breakSecsLeft = Math.ceil((midBreakEndTimeMsRef.current - Date.now()) / 1000);
        if (breakSecsLeft <= 0) {
          midBreakEndTimeMsRef.current = null;
          setIsMidBreakActive(false);
          setMidBreakRemainingSeconds(SMART_MICRO_BREAK_SECONDS);
          const resumedFocusSecs = Math.max(1, pausedFocusRemainingRef.current);
          pausedFocusRemainingRef.current = 0;
          setRemainingSeconds(resumedFocusSecs);
          endTimeMsRef.current = Date.now() + resumedFocusSecs * 1000;
          if (soundEnabled) playCompletionTone();
          sendWebNotification(
            'Micro-Break Complete',
            'Your 2-minute break finished. Resuming your focus timer cleanly.',
          );
        } else {
          setMidBreakRemainingSeconds(breakSecsLeft);
        }
      };

      const interval = window.setInterval(syncMicroBreak, 500);
      return () => window.clearInterval(interval);
    }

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
        sendWebNotification(
          'FocusFlow Timer Complete',
          mode === 'focus'
            ? 'Great deep work sprint! Time for a short break.'
            : 'Break complete! Ready for your next focus block.',
        );
        const finalStatus =
          mode === 'focus' && strictMode && hasViolationRef.current ? 'incomplete' : 'completed';
        void persistSession(finalStatus);
      } else {
        setRemainingSeconds(secsLeft);

        if (mode === 'focus' && smartMidBreaksEnabled && !smartBreakPrompt) {
          const elapsedSecs = Math.max(0, totalSeconds - secsLeft);
          const mark = nextSmartBreakMarkSeconds(
            focusMinutes,
            elapsedSecs,
            lastTriggeredBreakMarkRef.current,
            secsLeft,
          );
          if (mark !== null) {
            const nextCycle =
              mark >= SMART_BREAK_SECOND_MARK_SECONDS
                ? deepCycleCountRef.current + 1
                : deepCycleCountRef.current;
            deepCycleCountRef.current = nextCycle;
            lastTriggeredBreakMarkRef.current = mark;
            const prompt = buildSmartBreakPrompt(mark, Math.max(0, nextCycle - 1));
            setSmartBreakPrompt(prompt);
            if (soundEnabled) playCompletionTone();
            sendWebNotification(`${prompt.title} (2m)`, prompt.message);
          }
        }
      }
    };

    const interval = window.setInterval(syncClock, 500);
    return () => window.clearInterval(interval);
  }, [
    focusMinutes,
    isMidBreakActive,
    isRunning,
    midBreakRemainingSeconds,
    mode,
    persistSession,
    remainingSeconds,
    smartBreakPrompt,
    smartMidBreaksEnabled,
    soundEnabled,
    strictMode,
    totalSeconds,
  ]);

  // Companion browser extension bridge: handshake, strict state broadcast & tab violation listener
  useEffect(() => {
    const isStrictActive = strictMode && isRunning && (mode === 'focus' || isMidBreakActive);
    const activeRemaining = isMidBreakActive ? midBreakRemainingSeconds : remainingSeconds;
    const payload = {
      type: 'FLOW_STRICT_FOCUS_UPDATE',
      isStrictActive,
      remainingSeconds: isStrictActive ? activeRemaining : 0,
      customBlockedDomains: getCustomBlockedSites(),
      updatedAt: Date.now(),
    };

    try {
      window.localStorage.setItem('flow_strict_focus_state', JSON.stringify(payload));
      window.postMessage(payload, '*');
    } catch {
      // Ignore storage or postMessage restriction
    }
  }, [isMidBreakActive, isRunning, midBreakRemainingSeconds, mode, remainingSeconds, strictMode]);

  useEffect(() => {
    const handleExtensionMessage = (event: MessageEvent) => {
      if (event.source !== window || !event.data || typeof event.data !== 'object') return;
      const data = event.data as { type?: string; domain?: string; category?: string };

      if (data.type === 'FLOW_EXTENSION_CONNECTED') {
        setExtensionConnected(true);
        return;
      }

      if (data.type === 'FLOW_TAB_VIOLATION') {
        setExtensionConnected(true);
        if (strictMode && isRunning && (mode === 'focus' || isMidBreakActive)) {
          const domainLabel = data.domain ? data.domain : 'blocked website';
          triggerViolation(`Blocked tab opened: ${domainLabel}`);
        }
      }
    };

    window.addEventListener('message', handleExtensionMessage);
    window.postMessage({ type: 'FLOW_EXTENSION_PING' }, '*');

    return () => {
      window.removeEventListener('message', handleExtensionMessage);
    };
  }, [isMidBreakActive, isRunning, mode, strictMode, triggerViolation]);

  // Strict Focus monitor via both visibilitychange and window.blur (stays active during micro-breaks)
  useEffect(() => {
    const inProtectedSession = mode === 'focus' || isMidBreakActive;
    if (!strictMode || !isRunning || !inProtectedSession) return;

    const handleViolationAway = (sourceReason: string) => {
      if (suppressBlurRef.current) return;
      if (blurStartRef.current === null) {
        blurStartRef.current = Date.now();
      }
      triggerViolation(sourceReason);
    };

    const handleReturnFocus = () => {
      if (blurStartRef.current !== null) {
        const awaySec = Math.max(1, Math.round((Date.now() - blurStartRef.current) / 1000));
        blurStartRef.current = null;
        if (awaySec >= 2) {
          setDistractionPrompt({
            open: true,
            reason: `Left FocusFlow tab/window for ${awaySec}s during Strict Focus`,
          });
        }
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        handleViolationAway('Switched away from the FocusFlow browser tab during Strict Focus.');
      } else {
        handleReturnFocus();
      }
    };

    const handleWindowBlur = () => {
      handleViolationAway('Browser window lost focus or minimized during Strict Focus.');
    };

    const handleWindowFocus = () => {
      handleReturnFocus();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [isMidBreakActive, isRunning, mode, strictMode, triggerViolation]);

  const switchMode = useCallback(
    (nextMode: TimerMode) => {
      if (isRunning || isMidBreakActive) {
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
      lastTriggeredBreakMarkRef.current = -1;
      deepCycleCountRef.current = 0;
      setSmartBreakPrompt(null);
      clearViolation();
      return true;
    },
    [
      clearViolation,
      focusMinutes,
      isMidBreakActive,
      isRunning,
      longBreakMinutes,
      shortBreakMinutes,
      showToast,
    ],
  );

  const startPause = useCallback(() => {
    if (isMidBreakActive) return;

    if (!isRunning) {
      const isFreshFocus =
        mode === 'focus' && (!startedAtRef.current || remainingSeconds === totalSeconds);
      if (isFreshFocus) {
        startedAtRef.current = new Date();
        sessionUuidRef.current = crypto.randomUUID();
        lastTriggeredBreakMarkRef.current = -1;
        deepCycleCountRef.current = 0;
        setSmartBreakPrompt(null);
        clearViolation();
      }
      if (
        mode === 'focus' &&
        'Notification' in window &&
        Notification.permission === 'default'
      ) {
        suppressBlurRef.current = true;
        void Notification.requestPermission().finally(() => {
          window.setTimeout(() => {
            suppressBlurRef.current = false;
          }, 500);
        });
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
  }, [clearViolation, isMidBreakActive, isRunning, mode, remainingSeconds, totalSeconds]);

  const reset = useCallback(
    async (forceAbandon = false) => {
      const effectiveRemaining = isMidBreakActive
        ? pausedFocusRemainingRef.current
        : remainingSeconds;
      const elapsedSeconds = totalSeconds - effectiveRemaining;
      endTimeMsRef.current = null;
      midBreakEndTimeMsRef.current = null;
      pausedFocusRemainingRef.current = 0;
      setIsMidBreakActive(false);
      setMidBreakRemainingSeconds(SMART_MICRO_BREAK_SECONDS);
      setSmartBreakPrompt(null);
      setIsRunning(false);
      lastTriggeredBreakMarkRef.current = -1;
      deepCycleCountRef.current = 0;

      if (forceAbandon && mode === 'focus' && elapsedSeconds >= 60) {
        await persistSession(
          'incomplete',
          Math.max(1, Math.round(elapsedSeconds / 60)),
          violationReasonRef.current || 'Ended early before completion',
        );
      } else {
        clearViolation();
      }
      setRemainingSeconds(totalSeconds);
      startedAtRef.current = null;
    },
    [clearViolation, isMidBreakActive, mode, persistSession, remainingSeconds, totalSeconds],
  );

  const completeNow = useCallback(async () => {
    const effectiveRemaining = isMidBreakActive
      ? pausedFocusRemainingRef.current
      : remainingSeconds;
    const elapsedSeconds = totalSeconds - effectiveRemaining;
    if (elapsedSeconds < 60 && mode === 'focus') {
      showToast({
        variant: 'warning',
        title: 'Sprint too short',
        description: 'Focus for at least 1 minute before logging a completed session.',
      });
      return;
    }
    endTimeMsRef.current = null;
    midBreakEndTimeMsRef.current = null;
    pausedFocusRemainingRef.current = 0;
    setIsMidBreakActive(false);
    setMidBreakRemainingSeconds(SMART_MICRO_BREAK_SECONDS);
    setSmartBreakPrompt(null);
    setIsRunning(false);
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    const finalStatus =
      mode === 'focus' && strictMode && hasViolationRef.current ? 'incomplete' : 'completed';
    await persistSession(finalStatus, mins);
    setRemainingSeconds(totalSeconds);
  }, [
    isMidBreakActive,
    mode,
    persistSession,
    remainingSeconds,
    showToast,
    strictMode,
    totalSeconds,
  ]);

  const takeMidBreak = useCallback(() => {
    if (mode !== 'focus' || isMidBreakActive) return;
    const currentRemaining =
      endTimeMsRef.current !== null
        ? Math.max(1, Math.ceil((endTimeMsRef.current - Date.now()) / 1000))
        : remainingSeconds;
    pausedFocusRemainingRef.current = currentRemaining;
    endTimeMsRef.current = null;
    setRemainingSeconds(currentRemaining);
    setSmartBreakPrompt(null);
    setMidBreakRemainingSeconds(SMART_MICRO_BREAK_SECONDS);
    midBreakEndTimeMsRef.current = Date.now() + SMART_MICRO_BREAK_SECONDS * 1000;
    setIsMidBreakActive(true);
    setIsRunning(true);
    showToast({
      variant: 'info',
      title: '2-Min Micro-Break Started',
      description: 'Focus countdown paused cleanly. Stay in FocusFlow to keep Strict Mode intact.',
    });
  }, [isMidBreakActive, mode, remainingSeconds, showToast]);

  const dismissSmartBreakPrompt = useCallback(() => {
    setSmartBreakPrompt(null);
  }, []);

  const resumeFromMidBreak = useCallback(() => {
    if (!isMidBreakActive) return;
    midBreakEndTimeMsRef.current = null;
    setIsMidBreakActive(false);
    setMidBreakRemainingSeconds(SMART_MICRO_BREAK_SECONDS);
    const resumedSecs = Math.max(1, pausedFocusRemainingRef.current);
    pausedFocusRemainingRef.current = 0;
    setRemainingSeconds(resumedSecs);
    endTimeMsRef.current = Date.now() + resumedSecs * 1000;
    setIsRunning(true);
    showToast({
      variant: 'success',
      title: 'Focus Resumed',
      description: 'Back to your focus countdown.',
    });
  }, [isMidBreakActive, showToast]);

  const requestSmartBreakNow = useCallback(() => {
    if (mode !== 'focus' || isMidBreakActive || !isEligibleSmartBreakSession(focusMinutes)) return;
    const elapsedSecs = Math.max(0, totalSeconds - remainingSeconds);
    const mark =
      elapsedSecs >= SMART_BREAK_SECOND_MARK_SECONDS
        ? SMART_BREAK_SECOND_MARK_SECONDS
        : SMART_BREAK_FIRST_MARK_SECONDS;
    const prompt = buildSmartBreakPrompt(mark, deepCycleCountRef.current);
    setSmartBreakPrompt(prompt);
  }, [focusMinutes, isMidBreakActive, mode, remainingSeconds, totalSeconds]);

  const selectFocusPreset = useCallback(
    (mins: number) => {
      if (isRunning || isMidBreakActive) return;
      setFocusMinutes(mins);
      if (mode === 'focus') {
        setRemainingSeconds(mins * 60);
      }
    },
    [isMidBreakActive, isRunning, mode],
  );

  const updateDurations = useCallback(
    (focus: number, shortBreak: number, longBreak: number) => {
      setFocusMinutes(focus);
      setShortBreakMinutes(shortBreak);
      setLongBreakMinutes(longBreak);
      if (!isRunning && !isMidBreakActive) {
        setRemainingSeconds(
          (mode === 'focus' ? focus : mode === 'short_break' ? shortBreak : longBreak) * 60,
        );
      }
    },
    [isMidBreakActive, isRunning, mode],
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
        smartMidBreaksEnabled,
        extensionConnected,
        hasSessionViolation,
        violationReason,
        selectedActivity,
        selectedTaskId,
        isSavingSession,
        distractionPrompt,
        smartBreakPrompt,
        isMidBreakActive,
        midBreakRemainingSeconds,
        latestFocusStats,
        setStrictMode,
        setSoundEnabled,
        setSmartMidBreaksEnabled,
        setSelectedActivity,
        setSelectedTaskId,
        dismissDistractionPrompt,
        takeMidBreak,
        dismissSmartBreakPrompt,
        resumeFromMidBreak,
        requestSmartBreakNow,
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
