import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardHeader,
  CardTitle,
  DataTable,
  FocusShieldBadge,
  Input,
  Modal,
  SegmentedControl,
  Select,
  Switch,
  type TableColumn,
} from '@/components';
import { useAuth, useToast } from '@/hooks';
import { focusService, getErrorMessage, taskService } from '@/services';
import type { FocusSessionRecord, TaskItem } from '@/types';
import { cn } from '@/utils';

type TimerMode = 'focus' | 'short_break' | 'long_break';

const MODE_OPTIONS: Array<{ value: TimerMode; label: string }> = [
  { value: 'focus', label: 'Focus' },
  { value: 'short_break', label: 'Short Break' },
  { value: 'long_break', label: 'Long Break' },
];

const QUICK_FOCUS_PRESETS = [15, 25, 45, 60, 90] as const;

const DISTRACTION_CATEGORIES = [
  'Social Media',
  'Notifications',
  'Messaging / Email',
  'Browser Tabs',
  'Environment',
  'Other',
] as const;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function toSqlDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function playCompletionTone(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    // Ignore audio context restrictions
  }
}

export function TimerPage() {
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
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [sessions, setSessions] = useState<FocusSessionRecord[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [isSavingSession, setIsSavingSession] = useState(false);

  // Settings modal state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draftFocus, setDraftFocus] = useState(String(focusMinutes));
  const [draftShort, setDraftShort] = useState(String(shortBreakMinutes));
  const [draftLong, setDraftLong] = useState(String(longBreakMinutes));
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // Strict-mode distraction modal state
  const [distractionModalOpen, setDistractionModalOpen] = useState(false);
  const [distractionReason, setDistractionReason] = useState('');
  const [distractionCategory, setDistractionCategory] = useState<string>('Browser Tabs');
  const [isLoggingDistraction, setIsLoggingDistraction] = useState(false);

  const startedAtRef = useRef<Date | null>(null);
  const sessionUuidRef = useRef<string>(crypto.randomUUID());
  const blurStartRef = useRef<number | null>(null);
  const timerCardRef = useRef<HTMLDivElement | null>(null);

  const totalSeconds =
    mode === 'focus'
      ? focusMinutes * 60
      : mode === 'short_break'
        ? shortBreakMinutes * 60
        : longBreakMinutes * 60;

  const loadTimerData = useCallback(async () => {
    if (!userId) return;
    setLoadingSessions(true);
    setSessionsError(null);
    const [sessionsRes, tasksRes] = await Promise.allSettled([
      focusService.getRecentSessions(userId, 20),
      taskService.getTasks(userId),
    ]);

    if (sessionsRes.status === 'fulfilled') {
      setSessions(sessionsRes.value);
    } else {
      setSessionsError(getErrorMessage(sessionsRes.reason, 'Failed to load session history.'));
    }

    if (tasksRes.status === 'fulfilled') {
      setTasks(tasksRes.value.filter((t) => !t.is_completed));
    }
    setLoadingSessions(false);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    Promise.allSettled([
      focusService.getRecentSessions(userId, 20),
      taskService.getTasks(userId),
    ]).then(([sessionsRes, tasksRes]) => {
      if (!active) return;
      if (sessionsRes.status === 'fulfilled') {
        setSessions(sessionsRes.value);
      } else {
        setSessionsError(getErrorMessage(sessionsRes.reason, 'Failed to load session history.'));
      }
      if (tasksRes.status === 'fulfilled') {
        setTasks(tasksRes.value.filter((t) => !t.is_completed));
      }
      setLoadingSessions(false);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const persistSession = useCallback(
    async (status: 'completed' | 'abandoned', customDurationMins?: number) => {
      if (!userId) return;
      const plannedMins = Math.max(1, Math.round(totalSeconds / 60));
      const elapsedMins = Math.max(1, Math.round((totalSeconds - remainingSeconds) / 60));
      const durationMinutes = customDurationMins ?? (status === 'completed' ? plannedMins : elapsedMins);
      const completedAt = new Date();
      const startedAt =
        startedAtRef.current ?? new Date(completedAt.getTime() - durationMinutes * 60_000);
      const linkedTask = tasks.find((t) => String(t.id) === selectedTaskId);

      setIsSavingSession(true);
      try {
        await focusService.logSession({
          user_id: userId,
          duration_minutes: durationMinutes,
          session_type: mode === 'focus' ? 'pomodoro' : mode,
          task_id: linkedTask ? linkedTask.id : null,
          tag: linkedTask?.category || (mode === 'focus' ? 'Deep Work' : 'Break'),
          status,
          started_at: toSqlDateTime(startedAt),
          completed_at: toSqlDateTime(completedAt),
          session_uuid: sessionUuidRef.current,
        });

        window.dispatchEvent(new Event('ff:workspace-updated'));
        await loadTimerData();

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
    [loadTimerData, mode, remainingSeconds, selectedTaskId, showToast, tasks, totalSeconds, userId],
  );

  // Countdown tick
  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setIsRunning(false);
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
          return totalSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRunning, mode, persistSession, soundEnabled, totalSeconds]);

  // Strict Focus tab visibility monitoring
  useEffect(() => {
    if (!strictMode || !isRunning || mode !== 'focus') return;

    const handleVisibility = () => {
      if (document.hidden) {
        blurStartRef.current = Date.now();
      } else if (blurStartRef.current !== null) {
        const awaySec = Math.round((Date.now() - blurStartRef.current) / 1000);
        blurStartRef.current = null;
        if (awaySec >= 3) {
          setIsRunning(false);
          setDistractionReason(`Left FocusFlow tab for ${awaySec}s during strict focus`);
          setDistractionModalOpen(true);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isRunning, mode, strictMode]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleModeChange = (nextMode: TimerMode) => {
    if (isRunning) {
      showToast({
        variant: 'warning',
        title: 'Timer is running',
        description: 'Pause or reset the active session before switching modes.',
      });
      return;
    }
    setMode(nextMode);
    const nextSeconds =
      (nextMode === 'focus'
        ? focusMinutes
        : nextMode === 'short_break'
          ? shortBreakMinutes
          : longBreakMinutes) * 60;
    setRemainingSeconds(nextSeconds);
    startedAtRef.current = null;
  };

  const handleStartPause = () => {
    if (!isRunning) {
      if (!startedAtRef.current) {
        startedAtRef.current = new Date();
        sessionUuidRef.current = crypto.randomUUID();
      }
      setIsRunning(true);
    } else {
      setIsRunning(false);
    }
  };

  const handleReset = async () => {
    const elapsedSeconds = totalSeconds - remainingSeconds;
    setIsRunning(false);
    if (mode === 'focus' && elapsedSeconds >= 60) {
      await persistSession('abandoned', Math.max(1, Math.round(elapsedSeconds / 60)));
    }
    setRemainingSeconds(totalSeconds);
    startedAtRef.current = null;
  };

  const handleCompleteNow = async () => {
    const elapsedSeconds = totalSeconds - remainingSeconds;
    if (elapsedSeconds < 60 && mode === 'focus') {
      showToast({
        variant: 'warning',
        title: 'Sprint too short',
        description: 'Focus for at least 1 minute before logging a completed session.',
      });
      return;
    }
    setIsRunning(false);
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    await persistSession('completed', mins);
    setRemainingSeconds(totalSeconds);
  };

  const handleSelectFocusPreset = (mins: number) => {
    if (isRunning) return;
    setFocusMinutes(mins);
    if (mode === 'focus') {
      setRemainingSeconds(mins * 60);
    }
  };

  const handleSaveCustomDurations = () => {
    const f = Number(draftFocus);
    const s = Number(draftShort);
    const l = Number(draftLong);

    if (!Number.isInteger(f) || f < 1 || f > 720) {
      setSettingsError('Focus duration must be between 1 and 720 minutes.');
      return;
    }
    if (!Number.isInteger(s) || s < 1 || s > 60) {
      setSettingsError('Short break must be between 1 and 60 minutes.');
      return;
    }
    if (!Number.isInteger(l) || l < 1 || l > 90) {
      setSettingsError('Long break must be between 1 and 90 minutes.');
      return;
    }

    setSettingsError(null);
    setFocusMinutes(f);
    setShortBreakMinutes(s);
    setLongBreakMinutes(l);
    if (!isRunning) {
      setRemainingSeconds((mode === 'focus' ? f : mode === 'short_break' ? s : l) * 60);
    }
    setSettingsOpen(false);
    showToast({
      variant: 'success',
      title: 'Timer durations updated',
      description: `Focus ${f}m • Short Break ${s}m • Long Break ${l}m`,
    });
  };

  const handleLogDistraction = async () => {
    if (!userId || !distractionReason.trim()) return;
    setIsLoggingDistraction(true);
    try {
      await focusService.logDistraction({
        user_id: userId,
        reason: distractionReason.trim(),
        category: distractionCategory,
        duration_seconds: 15,
      });
      window.dispatchEvent(new Event('ff:workspace-updated'));
      setDistractionModalOpen(false);
      setDistractionReason('');
      showToast({
        variant: 'info',
        title: 'Distraction logged',
        description: 'Recorded in your Distraction Analysis log.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Failed to log distraction',
        description: getErrorMessage(err),
      });
    } finally {
      setIsLoggingDistraction(false);
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && timerCardRef.current) {
        await timerCardRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const progress = totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;
  const ringRadius = 112;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(1, Math.max(0, progress)));

  const [todayPrefix] = useState(() => new Date().toISOString().slice(0, 10));
  const completedTodayCount = sessions.filter(
    (s) =>
      s.status === 'completed' &&
      !s.session_type.toLowerCase().includes('break') &&
      (s.completed_at?.startsWith(todayPrefix) || s.started_at?.startsWith(todayPrefix)),
  ).length;

  const sessionColumns = useMemo<Array<TableColumn<FocusSessionRecord>>>(
    () => [
      {
        key: 'focus_block',
        header: 'Session',
        render: (row) => (
          <div>
            <p className="font-semibold text-text capitalize">
              {row.task_title || row.tag || row.session_type}
            </p>
            <p className="text-xs text-muted capitalize">{row.session_type}</p>
          </div>
        ),
      },
      {
        key: 'duration',
        header: 'Duration',
        align: 'right',
        render: (row) => (
          <span className="font-mono text-xs font-bold text-text ff-tabular">
            {row.duration_minutes}m
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => (
          <Badge variant={row.status === 'completed' ? 'success' : 'warning'}>
            {row.status}
          </Badge>
        ),
      },
      {
        key: 'time',
        header: 'Logged',
        align: 'right',
        render: (row) => (
          <span className="text-xs text-muted">{row.completed_at || row.started_at}</span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Timer Engine Card */}
        <div ref={timerCardRef} className="lg:col-span-7">
          <Card
            padding="lg"
            className="flex h-full flex-col items-center justify-between gap-6"
          >
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <SegmentedControl value={mode} onChange={handleModeChange} options={MODE_OPTIONS} />

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setSoundEnabled((prev) => !prev)}
                title={soundEnabled ? 'Mute completion tone' : 'Enable completion tone'}
                aria-label="Toggle completion sound"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  setDraftFocus(String(focusMinutes));
                  setDraftShort(String(shortBreakMinutes));
                  setDraftLong(String(longBreakMinutes));
                  setSettingsError(null);
                  setSettingsOpen(true);
                }}
                title="Customize timer durations"
                aria-label="Timer settings"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen focus mode'}
                aria-label="Toggle fullscreen"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Circular Countdown Display */}
          <div className="relative flex h-64 w-64 items-center justify-center">
            <svg className="h-64 w-64 -rotate-90" viewBox="0 0 256 256" aria-hidden="true">
              <circle
                cx="128"
                cy="128"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-border"
              />
              <circle
                cx="128"
                cy="128"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className={cn(
                  'transition-all duration-500',
                  mode === 'focus' ? 'text-primary' : 'text-cyan',
                )}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-bold tracking-[0.14em] text-primary-light uppercase">
                {mode === 'focus' ? 'Deep Work' : mode === 'short_break' ? 'Short Break' : 'Long Break'}
              </span>
              <span className="mt-1 font-mono text-5xl font-extrabold tracking-tight text-text ff-tabular">
                {formatClock(remainingSeconds)}
              </span>
              <span className="mt-1.5 text-xs text-muted">
                {completedTodayCount} sessions completed today
              </span>
            </div>
          </div>

          {/* Focus Preset Pills */}
          {mode === 'focus' && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {QUICK_FOCUS_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={isRunning}
                  onClick={() => handleSelectFocusPreset(mins)}
                  className={cn(
                    'cursor-pointer rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                    focusMinutes === mins
                      ? 'border-primary bg-primary-subtle text-primary-light'
                      : 'border-border bg-surface-variant/60 text-muted hover:text-text',
                  )}
                >
                  {mins}m
                </button>
              ))}
            </div>
          )}

          {/* Action Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              variant="primary"
              onClick={handleStartPause}
              leftIcon={
                isRunning ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )
              }
              className="min-w-[150px]"
            >
              {isRunning ? 'Pause' : remainingSeconds < totalSeconds ? 'Resume' : 'Start Focus'}
            </Button>

            <Button
              size="lg"
              variant="secondary"
              onClick={handleCompleteNow}
              isLoading={isSavingSession}
              disabled={remainingSeconds === totalSeconds}
              leftIcon={<CheckCircle2 className="h-4 w-4 text-success" />}
            >
              Log Complete
            </Button>

            <Button
              size="lg"
              variant="outline"
              onClick={handleReset}
              disabled={isSavingSession || (remainingSeconds === totalSeconds && !isRunning)}
              leftIcon={<RotateCcw className="h-4 w-4" />}
            >
              Reset
            </Button>
          </div>
          </Card>
        </div>

        {/* Session Context & Strict Focus Controls */}
        <div className="space-y-4 lg:col-span-5">
          <Card padding="lg" className="space-y-4">
            <CardHeader className="mb-0">
              <div>
                <CardEyebrow>Session Context</CardEyebrow>
                <CardTitle className="mt-1">Link Active Task</CardTitle>
                <CardDescription>
                  Associate this sprint with a pending task to track category focus time.
                </CardDescription>
              </div>
            </CardHeader>

            <Select
              label="Active Task (Optional)"
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              disabled={isRunning}
              options={[
                { value: '', label: 'General Deep Work (No specific task)' },
                ...tasks.map((t) => ({
                  value: String(t.id),
                  label: `${t.title} (${t.category || 'General'})`,
                })),
              ]}
            />
          </Card>

          <Card padding="lg" className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <FocusShieldBadge active={strictMode && isRunning} />
                <CardTitle className="pt-1">Strict Focus Mode</CardTitle>
                <CardDescription>
                  Monitors browser tab switches during Focus sprints and prompts you to log
                  distractions. (Note: Browsers cannot block native desktop apps like Android&apos;s
                  Accessibility Service.)
                </CardDescription>
              </div>
              <Switch
                checked={strictMode}
                onChange={setStrictMode}
                aria-label="Toggle Strict Focus Mode"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full"
              leftIcon={<ShieldAlert className="h-4 w-4 text-danger" />}
              onClick={() => {
                setDistractionReason('');
                setDistractionModalOpen(true);
              }}
            >
              Log a Distraction Manually
            </Button>
          </Card>
        </div>
      </div>

      {/* Session History Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardEyebrow>Database History</CardEyebrow>
            <h2 className="text-lg font-bold text-text">Logged Focus & Break Sessions</h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadTimerData}
            leftIcon={<Clock className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
        </div>

        {sessionsError && (
          <div className="flex items-center justify-between rounded-xl border border-danger/35 bg-danger/10 px-4 py-3 text-xs text-danger">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {sessionsError}
            </span>
            <Button size="sm" variant="outline" onClick={loadTimerData}>
              Retry
            </Button>
          </div>
        )}

        <DataTable
          columns={sessionColumns}
          data={sessions}
          rowKey={(row) => row.id}
          isLoading={loadingSessions}
          emptyMessage="No sessions logged yet. Start your first focus sprint above!"
        />
      </div>

      {/* Custom Durations Modal */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        eyebrow="Timer Configuration"
        title="Custom Interval Durations"
        description="Set Focus (1–720 min), Short Break (1–60 min), and Long Break (1–90 min)."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSettingsOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveCustomDurations}>
              Apply Durations
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {settingsError && (
            <p className="rounded-xl border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-danger">
              {settingsError}
            </p>
          )}
          <Input
            label="Focus Duration (minutes)"
            type="number"
            min={1}
            max={720}
            value={draftFocus}
            onChange={(e) => setDraftFocus(e.target.value)}
          />
          <Input
            label="Short Break (minutes)"
            type="number"
            min={1}
            max={60}
            value={draftShort}
            onChange={(e) => setDraftShort(e.target.value)}
          />
          <Input
            label="Long Break (minutes)"
            type="number"
            min={1}
            max={90}
            value={draftLong}
            onChange={(e) => setDraftLong(e.target.value)}
          />
        </div>
      </Modal>

      {/* Distraction Log Modal */}
      <Modal
        open={distractionModalOpen}
        onClose={() => setDistractionModalOpen(false)}
        eyebrow="Attention Shield"
        title="Log Interruption"
        description="Record what broke your focus to track patterns in Distraction Analysis."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDistractionModalOpen(false)}>
              Dismiss
            </Button>
            <Button
              variant="primary"
              isLoading={isLoggingDistraction}
              disabled={!distractionReason.trim()}
              onClick={handleLogDistraction}
            >
              Save Distraction
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Category"
            value={distractionCategory}
            onChange={(e) => setDistractionCategory(e.target.value)}
            options={DISTRACTION_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <Input
            label="What interrupted your focus?"
            placeholder="e.g. Checked messages, opened YouTube"
            value={distractionReason}
            onChange={(e) => setDistractionReason(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
