import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplets,
  Footprints,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  TreePine,
  Utensils,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  DataTable,
  FocusShieldBadge,
  Input,
  LiveTreeGrowthCard,
  Modal,
  SegmentedControl,
  Select,
  Switch,
  groupDailyForestTrees,
  resolveDayTreeParts,
  type TreePartCounts,
  type TableColumn,
} from '@/components';
import { useAuth, useTimer, useToast } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import { focusService, getErrorMessage, taskService } from '@/services';
import type { TimerMode } from '@/store';
import type { FocusSessionRecord, TaskItem } from '@/types';
import { cn, getLocalClientDate, SMART_BREAK_MIN_MINUTES, type SmartBreakCategory } from '@/utils';

const MODE_OPTIONS: Array<{ value: TimerMode; label: string }> = [
  { value: 'focus', label: 'Focus' },
  { value: 'short_break', label: 'Short Break' },
  { value: 'long_break', label: 'Long Break' },
];

const QUICK_FOCUS_PRESETS = [15, 25, 45, 60, 90] as const;

const ACTIVITY_PRESETS = [
  'Study / Exam Prep',
  'Coding / Project',
  'Reading',
  'Assignment',
] as const;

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

export function TimerPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const {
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
  } = useTimer();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [sessions, setSessions] = useState<FocusSessionRecord[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  // Settings modal state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draftFocus, setDraftFocus] = useState(String(focusMinutes));
  const [draftShort, setDraftShort] = useState(String(shortBreakMinutes));
  const [draftLong, setDraftLong] = useState(String(longBreakMinutes));
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // Distraction modal state
  const [manualDistractionOpen, setManualDistractionOpen] = useState(false);
  const [distractionReason, setDistractionReason] = useState('');
  const [distractionCategory, setDistractionCategory] = useState<string>('Browser Tabs');
  const [isLoggingDistraction, setIsLoggingDistraction] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [extensionGuideOpen, setExtensionGuideOpen] = useState(false);
  const [customActivityOpen, setCustomActivityOpen] = useState(false);
  const [customActivityDraft, setCustomActivityDraft] = useState('');

  const timerCardRef = useRef<HTMLDivElement | null>(null);
  const [todayPrefix] = useState(() => getLocalClientDate());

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

    const refresh = () => {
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
    };

    refresh();
    window.addEventListener('ff:workspace-updated', refresh);
    return () => {
      active = false;
      window.removeEventListener('ff:workspace-updated', refresh);
    };
  }, [userId]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleReset = async () => {
    const elapsedSeconds = totalSeconds - remainingSeconds;
    if (mode === 'focus' && elapsedSeconds >= 60) {
      setResetConfirmOpen(true);
      return;
    }
    await reset(false);
  };

  const handleConfirmReset = async () => {
    setResetConfirmOpen(false);
    await reset(true);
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
    updateDurations(f, s, l);
    setSettingsOpen(false);
    showToast({
      variant: 'success',
      title: 'Timer durations updated',
      description: `Focus ${f}m • Short Break ${s}m • Long Break ${l}m`,
    });
  };

  const isDistractionModalOpen = manualDistractionOpen || distractionPrompt.open;
  const effectiveDistractionReason =
    manualDistractionOpen ? distractionReason : distractionReason || distractionPrompt.reason;

  const closeDistractionModal = () => {
    setManualDistractionOpen(false);
    dismissDistractionPrompt();
    setDistractionReason('');
  };

  const handleLogDistraction = async () => {
    if (!userId || !effectiveDistractionReason.trim()) return;
    setIsLoggingDistraction(true);
    try {
      await focusService.logDistraction({
        user_id: userId,
        reason: effectiveDistractionReason.trim(),
        category: distractionCategory,
        duration_seconds: 15,
      });
      window.dispatchEvent(new Event('ff:workspace-updated'));
      closeDistractionModal();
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

  const completedTodayCount = sessions.filter(
    (s) =>
      s.status === 'completed' &&
      !s.session_type.toLowerCase().includes('break') &&
      (s.completed_at?.startsWith(todayPrefix) || s.started_at?.startsWith(todayPrefix)),
  ).length;

  const todayCompletedMinutes = useMemo(() => {
    const fromSessions = sessions
      .filter(
        (s) =>
          s.status === 'completed' &&
          !(s.session_type || '').toLowerCase().includes('break') &&
          (s.client_date === todayPrefix ||
            (s.completed_at || s.started_at || s.created_at || '').startsWith(todayPrefix)),
      )
      .reduce((acc, s) => acc + Number(s.duration_minutes || 0), 0);
    return Math.max(fromSessions, Number(latestFocusStats?.today_focus_minutes ?? 0));
  }, [latestFocusStats?.today_focus_minutes, sessions, todayPrefix]);

  const todayParts = useMemo<TreePartCounts>(() => {
    const { todayTree } = groupDailyForestTrees(sessions, latestFocusStats?.daily_forest, todayPrefix);
    const derived = resolveDayTreeParts(todayTree);
    return {
      stems_count: Math.max(derived.stems_count, Number(latestFocusStats?.today_stems_count ?? 0)),
      branches_count: Math.max(
        derived.branches_count,
        Number(latestFocusStats?.today_branches_count ?? 0),
      ),
      leaves_count: Math.max(
        derived.leaves_count,
        Number(latestFocusStats?.today_leaves_count ?? 0),
      ),
      fruits_count: Math.max(
        derived.fruits_count,
        Number(latestFocusStats?.today_fruits_count ?? 0),
      ),
      withered_count: Math.max(
        derived.withered_count,
        Number(latestFocusStats?.today_withered_count ?? 0),
      ),
    };
  }, [latestFocusStats, sessions, todayPrefix]);

  const sessionColumns = useMemo<Array<TableColumn<FocusSessionRecord>>>(
    () => [
      {
        key: 'focus_block',
        header: 'Session',
        render: (row) => (
          <div>
            <p className="font-semibold text-text capitalize">
              {row.activity_type || row.task_title || row.tag || row.session_type}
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
            {row.status === 'completed' ? 'Completed' : 'Interrupted'}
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

  const renderBreakCategoryIcon = (category: SmartBreakCategory) => {
    switch (category) {
      case 'hydration':
        return <Droplets className="h-5 w-5 text-[#C4B5FD]" />;
      case 'meal':
        return <Utensils className="h-5 w-5 text-[#C4B5FD]" />;
      case 'walk_stretch':
      case 'stretch':
      case 'walk':
        return <Footprints className="h-5 w-5 text-[#C4B5FD]" />;
      case 'mini_meditation':
        return <Wind className="h-5 w-5 text-[#C4B5FD]" />;
    }
  };

  return (
    <div className="space-y-6">
      {hasSessionViolation && strictMode && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/45 bg-amber-500/12 px-4 py-3 text-xs text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <p className="font-bold text-amber-300">
                Strict Focus Violation Detected — Session Disqualified from Streak & Consistency
              </p>
              <p className="mt-0.5 text-amber-200/85">
                {violationReason ||
                  'You left the FocusFlow tab during Strict Focus. When this session finishes, it will log as incomplete.'}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Timer Engine Card */}
        <div ref={timerCardRef} className="lg:col-span-7">
          <Card
            padding="lg"
            className="flex h-full flex-col items-center justify-between gap-6"
          >
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <SegmentedControl value={mode} onChange={switchMode} options={MODE_OPTIONS} />

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  title={soundEnabled ? 'Mute completion tone' : 'Enable completion tone'}
                  aria-label="Toggle completion sound"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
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

            {isMidBreakActive && (
              <div className="w-full rounded-2xl border border-[#8B5CF6]/55 bg-[#070510] p-4 shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.12em] text-[#A78BFA] uppercase">
                      2-Min Micro-Break Active
                    </p>
                    <p className="mt-0.5 font-mono text-2xl font-extrabold text-white ff-tabular">
                      {formatClock(midBreakRemainingSeconds)}
                    </p>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">
                      Focus timer paused. Stay in FocusFlow—Strict Mode stays enforced.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    className="bg-[#7C3AED] text-white hover:bg-[#6D28D9]"
                    onClick={resumeFromMidBreak}
                  >
                    Resume Focus
                  </Button>
                </div>
              </div>
            )}

            {/* Activity Category Selector */}
            {mode === 'focus' && (
              <div className="w-full space-y-2 text-center">
                {isRunning ? (
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/45 bg-[#12101E] px-4 py-1.5 text-xs font-semibold text-[#C4B5FD]">
                    <span>Focusing on: {selectedActivity}</span>
                  </div>
                ) : (
                  <>
                    <p className="text-xs font-semibold text-muted">
                      Select Focus Activity Tag
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {ACTIVITY_PRESETS.map((act) => {
                        const active = selectedActivity === act;
                        return (
                          <button
                            key={act}
                            type="button"
                            onClick={() => setSelectedActivity(act)}
                            className={cn(
                              'cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                              active
                                ? 'border-[#8B5CF6] bg-[#7C3AED] text-white'
                                : 'border-border bg-surface-variant/60 text-muted hover:text-text',
                            )}
                          >
                            {act}
                          </button>
                        );
                      })}
                      {(() => {
                        const isCustom = !ACTIVITY_PRESETS.includes(
                          selectedActivity as (typeof ACTIVITY_PRESETS)[number],
                        );
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              setCustomActivityDraft(isCustom ? selectedActivity : '');
                              setCustomActivityOpen(true);
                            }}
                            className={cn(
                              'cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                              isCustom
                                ? 'border-[#8B5CF6] bg-[#7C3AED] text-white'
                                : 'border-[#8B5CF6]/40 bg-[#12101E] text-[#C4B5FD] hover:border-[#8B5CF6]/70',
                            )}
                          >
                            {isCustom ? selectedActivity : '+ Custom'}
                          </button>
                        );
                      })()}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Live Growing Tree */}
            {mode === 'focus' && (
              <div className="w-full max-w-lg space-y-2.5">
                <LiveTreeGrowthCard
                  todayParts={todayParts}
                  todayCompletedMinutes={todayCompletedMinutes}
                  progress={totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0}
                  isCompleted={remainingSeconds === 0 && !hasSessionViolation}
                  isWithered={hasSessionViolation}
                  isRunning={isRunning}
                  durationMinutes={focusMinutes}
                />
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => navigate(ROUTES.GARDEN)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3.5 py-1 text-xs font-semibold text-[#10B981] transition-colors hover:bg-[#10B981]/20"
                  >
                    <TreePine className="h-3.5 w-3.5" />
                    View Flow Garden
                  </button>
                </div>
              </div>
            )}

            {/* Circular Countdown Display */}
            <div className="ff-dial-3d relative flex h-64 w-64 items-center justify-center rounded-full border border-border/80 bg-surface-variant/40">
              {isRunning && (
                <div
                  className={cn(
                    'ff-pulse-ring pointer-events-none absolute inset-2 rounded-full blur-xl',
                    mode === 'focus' ? 'bg-primary/20' : 'bg-cyan/20',
                  )}
                  aria-hidden="true"
                />
              )}
              <svg className="relative h-64 w-64 -rotate-90" viewBox="0 0 256 256" aria-hidden="true">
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
                  {mode === 'focus'
                    ? 'Deep Work'
                    : mode === 'short_break'
                      ? 'Short Break'
                      : 'Long Break'}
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
                    onClick={() => selectFocusPreset(mins)}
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
                disabled={isMidBreakActive}
                onClick={startPause}
                leftIcon={
                  isRunning ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 fill-current" />
                  )
                }
                className="min-w-[150px]"
              >
                {isMidBreakActive
                  ? 'Micro-Break'
                  : isRunning
                    ? 'Pause'
                    : remainingSeconds < totalSeconds
                      ? 'Resume'
                      : 'Start Focus'}
              </Button>

              <Button
                size="lg"
                variant="secondary"
                onClick={completeNow}
                isLoading={isSavingSession}
                disabled={remainingSeconds === totalSeconds && !isMidBreakActive}
                leftIcon={<CheckCircle2 className="h-4 w-4 text-success" />}
              >
                Log Complete
              </Button>

              <Button
                size="lg"
                variant="outline"
                onClick={handleReset}
                disabled={
                  isSavingSession ||
                  (remainingSeconds === totalSeconds && !isRunning && !isMidBreakActive)
                }
                leftIcon={<RotateCcw className="h-4 w-4" />}
              >
                Reset
              </Button>
            </div>

            {mode === 'focus' &&
              isRunning &&
              !isMidBreakActive &&
              !smartBreakPrompt &&
              focusMinutes >= SMART_BREAK_MIN_MINUTES && (
                <button
                  type="button"
                  onClick={requestSmartBreakNow}
                  className="cursor-pointer rounded-full border border-[#8B5CF6]/45 bg-[#7C3AED]/15 px-4 py-1.5 text-xs font-semibold text-[#C4B5FD] transition-colors hover:bg-[#7C3AED]/25"
                >
                  Take Smart Break (2m)
                </button>
              )}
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
                  distractions without stopping your timer.
                </CardDescription>
              </div>
              <Switch
                checked={strictMode}
                onChange={setStrictMode}
                aria-label="Toggle Strict Focus Mode"
              />
            </div>

            {extensionConnected ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-2 text-xs">
                <span className="flex items-center gap-2 font-semibold text-[#10B981]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  Extension Blocker Connected
                </span>
                <span className="text-[11px] text-[#10B981]/80">Auto-tab shield ready</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setExtensionGuideOpen(true)}
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#8B5CF6]/35 bg-[#070510] px-3 py-2 text-left text-xs text-[#C4B5FD] transition-colors hover:border-[#8B5CF6]/65 hover:bg-[#12101E]"
              >
                <span className="font-semibold">Install Extension for Auto-Tab Closing</span>
                <span className="text-[11px] text-slate-400">Setup guide</span>
              </button>
            )}

            <Button
              variant="outline"
              size="sm"
              className="w-full"
              leftIcon={<ShieldAlert className="h-4 w-4 text-danger" />}
              onClick={() => {
                setDistractionReason('');
                setManualDistractionOpen(true);
              }}
            >
              Log a Distraction Manually
            </Button>

            <div className="flex items-start justify-between gap-3 border-t border-border pt-4">
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-text">Smart Mid-Session Breaks</p>
                <p className="text-xs text-muted">
                  Triggers 2-min hydration, meal-window, stretch, or reset prompts on 30m+ focus sprints.
                </p>
              </div>
              <Switch
                checked={smartMidBreaksEnabled}
                onChange={setSmartMidBreaksEnabled}
                aria-label="Toggle Smart Mid-Session Breaks"
              />
            </div>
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
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-variant/60 px-3.5 py-3">
            <div>
              <p className="text-sm font-semibold text-text">Smart Mid-Session Breaks</p>
              <p className="text-xs text-muted">
                Hydration, meal, stretch, and mini-meditation cues for 30m+ sessions
              </p>
            </div>
            <Switch
              checked={smartMidBreaksEnabled}
              onChange={setSmartMidBreaksEnabled}
              aria-label="Toggle Smart Mid-Session Breaks in settings"
            />
          </div>
        </div>
      </Modal>

      {/* Dark Obsidian & Violet Smart Mid-Session Break Prompt Modal */}
      {smartBreakPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="smart-break-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#8B5CF6]/55 bg-[#070510] p-6 text-white shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#8B5CF6]/45 bg-[#7C3AED]/20">
                {renderBreakCategoryIcon(smartBreakPrompt.category)}
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-[0.12em] text-[#A78BFA] uppercase">
                  Smart Mid-Session Break ({smartBreakPrompt.durationMinutes}m)
                </p>
                <h3 id="smart-break-title" className="text-lg font-extrabold text-white">
                  {smartBreakPrompt.title}
                </h3>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#8B5CF6]/25 bg-[#12101E] p-3.5">
              <p className="text-sm leading-relaxed font-medium text-slate-100">
                {smartBreakPrompt.message}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {smartBreakPrompt.reason}
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <Button
                variant="primary"
                className="flex-1 bg-[#7C3AED] text-white hover:bg-[#6D28D9]"
                onClick={takeMidBreak}
              >
                Take 2-Min Break
              </Button>
              <Button
                variant="outline"
                className="flex-1 border-[#8B5CF6]/40 bg-[#12101E] text-[#C4B5FD] hover:bg-[#1B1730]"
                onClick={dismissSmartBreakPrompt}
              >
                Dismiss / Keep Focusing
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Distraction Log Modal */}
      <Modal
        open={isDistractionModalOpen}
        onClose={closeDistractionModal}
        eyebrow="Attention Shield"
        title="Log Interruption"
        description="Record what broke your focus to track patterns in Distraction Analysis."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={closeDistractionModal}>
              Dismiss
            </Button>
            <Button
              variant="primary"
              isLoading={isLoggingDistraction}
              disabled={!effectiveDistractionReason.trim()}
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
            value={effectiveDistractionReason}
            onChange={(e) => setDistractionReason(e.target.value)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => void handleConfirmReset()}
        isLoading={isSavingSession}
        title="Abandon active focus session?"
        description="Resetting now will record your elapsed focus time as an abandoned session in your history."
        confirmLabel="Reset & Record"
        cancelLabel="Keep Focusing"
      />

      <Modal
        open={customActivityOpen}
        onClose={() => setCustomActivityOpen(false)}
        eyebrow="Focus Tag"
        title="Custom Activity Name"
        description="Tag your deep work block to track time breakdown by category."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCustomActivityOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!customActivityDraft.trim()}
              onClick={() => {
                if (customActivityDraft.trim()) {
                  setSelectedActivity(customActivityDraft.trim());
                }
                setCustomActivityOpen(false);
              }}
            >
              Apply Tag
            </Button>
          </>
        }
      >
        <Input
          label="Activity Tag"
          placeholder="e.g. System Design Prep"
          value={customActivityDraft}
          onChange={(e) => setCustomActivityDraft(e.target.value)}
        />
      </Modal>

      <Modal
        open={extensionGuideOpen}
        onClose={() => setExtensionGuideOpen(false)}
        eyebrow="Companion Extension (MV3)"
        title="Load Flow Strict Focus Blocker"
        description="Automatically close or redirect distracting websites like Instagram, YouTube, X, and Roblox in Chrome or Edge."
        size="sm"
        footer={
          <Button variant="primary" onClick={() => setExtensionGuideOpen(false)}>
            Got It
          </Button>
        }
      >
        <ol className="space-y-2.5 text-xs leading-relaxed text-muted">
          <li>
            1. Open <span className="font-mono text-text">chrome://extensions</span> or{' '}
            <span className="font-mono text-text">edge://extensions</span> in your browser.
          </li>
          <li>
            2. Toggle <span className="font-semibold text-text">Developer mode</span> ON in the
            top-right corner.
          </li>
          <li>
            3. Click <span className="font-semibold text-text">Load unpacked</span> and select the{' '}
            <span className="font-mono text-text">flow_blocker_extension</span> folder inside{' '}
            <span className="font-mono text-text">FocusFlow_Web</span>, then refresh this page.
          </li>
        </ol>
      </Modal>
    </div>
  );
}
