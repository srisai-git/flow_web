import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Hourglass,
  Play,
  RefreshCw,
  Repeat,
  ShieldAlert,
  Sparkles,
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
  DashboardSkeleton,
  DataTable,
  EmptyState,
  FlowGardenCard,
  FocusActivityCard,
  MeditoFocusStats,
  PriorityBadge,
  StatCard,
  type TableColumn,
} from '@/components';
import { useAuth, useToast } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import {
  dashboardService,
  focusService,
  getErrorMessage,
  habitService,
  insightsService,
  taskService,
} from '@/services';
import type { DashboardData, FocusSessionRecord, InsightsData } from '@/types';
import { cn, resolveImageUrl } from '@/utils';
import { FocusTrendChart } from './dashboard/FocusTrendChart';
import { StreakModal } from './dashboard/StreakModal';

function formatSessionTimestamp(raw?: string | null): string {
  if (!raw) return '—';
  const normalized = raw.replace(' ', 'T');
  const dt = new Date(normalized);
  if (Number.isNaN(dt.getTime())) return raw;
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { user, preferences } = useAuth();
  const { showToast } = useToast();

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [insights, setInsights] = useState<InsightsData | null>(null);
  const [recentSessions, setRecentSessions] = useState<FocusSessionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [togglingTaskIds, setTogglingTaskIds] = useState<Record<number, boolean>>({});
  const [togglingHabitIds, setTogglingHabitIds] = useState<Record<number, boolean>>({});
  const [streakModalOpen, setStreakModalOpen] = useState(false);

  const userId = user?.id ?? 0;

  const loadWorkspace = useCallback(
    async (silent = false) => {
      if (!userId) return;
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const [dashResult, insightsResult, sessionsResult] = await Promise.allSettled([
          dashboardService.getDashboard(userId),
          insightsService.getInsights(userId),
          focusService.getRecentSessions(userId, 30),
        ]);

        if (dashResult.status === 'fulfilled') {
          setDashboard(dashResult.value.data ?? null);
        } else {
          throw dashResult.reason;
        }

        if (insightsResult.status === 'fulfilled') {
          setInsights(insightsResult.value);
        }

        if (sessionsResult.status === 'fulfilled') {
          setRecentSessions(sessionsResult.value);
        }
      } catch (err) {
        const msg = getErrorMessage(err, 'Unable to load your dashboard metrics.');
        setErrorMessage(msg);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [userId],
  );

  useEffect(() => {
    if (!userId) return;
    let active = true;

    Promise.allSettled([
      dashboardService.getDashboard(userId),
      insightsService.getInsights(userId),
      focusService.getRecentSessions(userId, 30),
    ]).then(([dashResult, insightsResult, sessionsResult]) => {
      if (!active) return;

      if (dashResult.status === 'fulfilled') {
        setDashboard(dashResult.value.data ?? null);
        setErrorMessage(null);
      } else {
        setErrorMessage(
          getErrorMessage(dashResult.reason, 'Unable to load your dashboard metrics.'),
        );
      }

      if (insightsResult.status === 'fulfilled') {
        setInsights(insightsResult.value);
      }

      if (sessionsResult.status === 'fulfilled') {
        setRecentSessions(sessionsResult.value);
      }

      setIsLoading(false);
      setIsRefreshing(false);
    });

    const handleStatsEvent = (evt: Event) => {
      const detail = (evt as CustomEvent<Record<string, unknown>>).detail;
      if (!detail || !active) return;
      setDashboard((prev) =>
        prev
          ? {
              ...prev,
              consistency_score: Number(detail.consistency_score ?? prev.consistency_score ?? 0),
              trees_grown: Number(detail.trees_grown ?? prev.trees_grown ?? 0),
              trees_withered: Number(detail.trees_withered ?? prev.trees_withered ?? 0),
              today_focus_minutes: Number(
                detail.today_focus_minutes ?? prev.today_focus_minutes ?? 0,
              ),
              today_tree_stage: Number(detail.today_tree_stage ?? prev.today_tree_stage ?? 0),
              today_stems_count: Number(detail.today_stems_count ?? prev.today_stems_count ?? 0),
              today_branches_count: Number(
                detail.today_branches_count ?? prev.today_branches_count ?? 0,
              ),
              today_leaves_count: Number(detail.today_leaves_count ?? prev.today_leaves_count ?? 0),
              today_fruits_count: Number(detail.today_fruits_count ?? prev.today_fruits_count ?? 0),
              today_withered_count: Number(
                detail.today_withered_count ?? prev.today_withered_count ?? 0,
              ),
              daily_forest: Array.isArray(detail.daily_forest)
                ? (detail.daily_forest as DashboardData['daily_forest'])
                : prev.daily_forest,
              current_streak: Number(detail.current_streak ?? prev.current_streak ?? 0),
              streak_days: Number(detail.current_streak ?? prev.streak_days ?? 0),
              longest_streak: Number(detail.longest_streak ?? prev.longest_streak ?? 0),
              total_sessions_completed: Number(
                detail.total_sessions_completed ?? prev.total_sessions_completed ?? 0,
              ),
              active_focus_days: Number(detail.active_focus_days ?? prev.active_focus_days ?? 0),
            }
          : prev,
      );
    };

    const handleWorkspaceRefresh = () => {
      if (active) {
        void loadWorkspace(true);
      }
    };

    window.addEventListener('ff:focus-stats-updated', handleStatsEvent);
    window.addEventListener('ff:workspace-updated', handleWorkspaceRefresh);
    window.addEventListener('focus', handleWorkspaceRefresh);

    return () => {
      active = false;
      window.removeEventListener('ff:focus-stats-updated', handleStatsEvent);
      window.removeEventListener('ff:workspace-updated', handleWorkspaceRefresh);
      window.removeEventListener('focus', handleWorkspaceRefresh);
    };
  }, [loadWorkspace, userId]);

  const handleToggleTask = async (taskId: number) => {
    if (!userId || !dashboard || togglingTaskIds[taskId]) return;
    const currentTask = dashboard.priority_tasks?.find((t) => t.id === taskId);
    if (!currentTask) return;

    const nextCompleted = !currentTask.is_completed;
    setTogglingTaskIds((prev) => ({ ...prev, [taskId]: true }));

    setDashboard((prev) => {
      if (!prev) return prev;
      const updated = (prev.priority_tasks ?? [])
        .map((t) => (t.id === taskId ? { ...t, is_completed: nextCompleted } : t))
        .filter((t) => !t.is_completed);
      return {
        ...prev,
        priority_tasks: updated,
        completed_task_count: nextCompleted
          ? Number(prev.completed_task_count ?? 0) + 1
          : Math.max(0, Number(prev.completed_task_count ?? 0) - 1),
        pending_task_count: nextCompleted
          ? Math.max(0, Number(prev.pending_task_count ?? 0) - 1)
          : Number(prev.pending_task_count ?? 0) + 1,
      };
    });

    try {
      await taskService.toggleTask({
        user_id: userId,
        task_id: taskId,
        is_completed: nextCompleted,
      });
      window.dispatchEvent(new Event('ff:workspace-updated'));
      showToast({
        variant: 'success',
        title: nextCompleted ? 'Priority completed' : 'Task reopened',
        description: currentTask.title,
      });
      loadWorkspace(true);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Failed to update task',
        description: getErrorMessage(err),
      });
      loadWorkspace(true);
    } finally {
      setTogglingTaskIds((prev) => {
        const copy = { ...prev };
        delete copy[taskId];
        return copy;
      });
    }
  };

  const handleToggleHabit = async (habitId: number) => {
    if (!userId || !dashboard || togglingHabitIds[habitId]) return;
    const currentHabit = dashboard.habits?.find((h) => h.id === habitId);
    if (!currentHabit) return;

    const nextCompleted = !currentHabit.is_completed_today;
    setTogglingHabitIds((prev) => ({ ...prev, [habitId]: true }));

    setDashboard((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        habits: (prev.habits ?? []).map((h) =>
          h.id === habitId
            ? {
                ...h,
                is_completed_today: nextCompleted,
                streak_count: nextCompleted
                  ? h.streak_count + 1
                  : Math.max(0, h.streak_count - 1),
              }
            : h,
        ),
        total_habits_completed: nextCompleted
          ? Number(prev.total_habits_completed ?? 0) + 1
          : Math.max(0, Number(prev.total_habits_completed ?? 0) - 1),
      };
    });

    try {
      const res = await habitService.toggleHabit({ user_id: userId, habit_id: habitId });
      window.dispatchEvent(new Event('ff:workspace-updated'));
      showToast({
        variant: 'success',
        title: res.is_completed ? 'Habit checked off' : 'Habit unchecked',
        description: `${currentHabit.title} updated.`,
      });
      loadWorkspace(true);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Failed to update habit',
        description: getErrorMessage(err),
      });
      loadWorkspace(true);
    } finally {
      setTogglingHabitIds((prev) => {
        const copy = { ...prev };
        delete copy[habitId];
        return copy;
      });
    }
  };

  const [todayFormatted] = useState(() =>
    new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    }),
  );

  const sessionColumns = useMemo<Array<TableColumn<FocusSessionRecord>>>(
    () => [
      {
        key: 'session',
        header: 'Focus Block',
        render: (row) => (
          <div>
            <p className="font-semibold text-text capitalize">
              {row.task_title || row.tag || row.session_type || 'Focus Session'}
            </p>
            <p className="text-xs text-muted capitalize">{row.session_type || 'pomodoro'}</p>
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
            {row.status === 'completed'
              ? 'Completed'
              : 'Interrupted'}
          </Badge>
        ),
      },
      {
        key: 'started_at',
        header: 'Recorded',
        align: 'right',
        render: (row) => (
          <span className="text-xs text-muted">
            {formatSessionTimestamp(row.completed_at || row.started_at || row.created_at)}
          </span>
        ),
      },
    ],
    [],
  );

  if (isLoading && !dashboard) {
    return <DashboardSkeleton />;
  }

  if (errorMessage && !dashboard) {
    return (
      <Card padding="lg" className="border-danger/35">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger/12 text-danger">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-text">Could not load dashboard</h2>
              <p className="mt-1 text-sm text-muted">{errorMessage}</p>
            </div>
          </div>
          <Button
            variant="primary"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => loadWorkspace(false)}
          >
            Retry
          </Button>
        </div>
      </Card>
    );
  }

  const displayName = dashboard?.user_name || user?.name || 'FocusFlow User';
  const avatarSrc = resolveImageUrl(
    dashboard?.user_avatar || dashboard?.avatar_url || user?.avatar_url || user?.avatar,
  );
  const focusMinutesToday = Number(dashboard?.focus_minutes_today ?? 0);
  const focusGoalMinutes = Math.max(
    1,
    Number(
      dashboard?.focus_goal_minutes ??
        preferences?.daily_focus_goal_minutes ??
        insights?.daily_focus_goal_minutes ??
        240,
    ),
  );
  const completedHours = (focusMinutesToday / 60).toFixed(1);
  const goalHours = (focusGoalMinutes / 60).toFixed(1).replace(/\.0$/, '');
  const progressRatio = Math.min(1, Math.max(0, focusMinutesToday / focusGoalMinutes));
  const progressPercent = Math.round(progressRatio * 100);
  const remainingMinutes = Math.max(0, focusGoalMinutes - focusMinutesToday);

  const streakDays = Number(
    dashboard?.current_streak ?? dashboard?.streak_days ?? insights?.current_streak_days ?? 0,
  );
  const longestStreak = Number(dashboard?.longest_streak ?? insights?.longest_streak_days ?? 0);
  const consistencyScore = Number(dashboard?.consistency_score ?? 0);
  const totalSessionsCompleted = Number(
    dashboard?.total_sessions_completed ?? insights?.total_sessions ?? 0,
  );
  const treesGrown = Number(dashboard?.trees_grown ?? totalSessionsCompleted);
  const treesWithered = Number(
    dashboard?.trees_withered ??
      recentSessions.filter(
        (s) =>
          !(s.session_type || '').toLowerCase().includes('break') &&
          (s.tree_status === 'withered' || s.status !== 'completed'),
      ).length,
  );
  const activeFocusDays = Number(dashboard?.active_focus_days ?? 0);
  const pendingTasksCount = Number(dashboard?.pending_task_count ?? 0);
  const completedTasksCount = Number(dashboard?.completed_task_count ?? 0);
  const totalHabitsCompleted = Number(dashboard?.total_habits_completed ?? 0);
  const totalFocusMinutes = Number(dashboard?.total_focus_minutes ?? 0);

  const priorityTasks = (dashboard?.priority_tasks ?? []).filter((t) => !t.is_completed);
  const habits = dashboard?.habits ?? [];
  const habitsDoneToday = habits.filter((h) => h.is_completed_today).length;

  const weekFocusMinutes = Number(insights?.week_focus_minutes ?? 0);
  const completionRate =
    insights?.tasks_summary?.completion_rate_percent ??
    (pendingTasksCount + completedTasksCount > 0
      ? Math.round((completedTasksCount / (pendingTasksCount + completedTasksCount)) * 100)
      : 0);
  const distractionEvents = Number(insights?.distractions_summary?.total_events ?? 0);
  const distractionPerSession = insights?.distractions_summary?.per_session_rate ?? 0;
  const topDistractionCategory = insights?.distractions_summary?.top_category ?? 'None';
  const dailyChartData = insights?.daily_chart_data ?? [];

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - progressRatio);

  return (
    <div className="space-y-6">
      {/* Inline error notice if a background refresh fails */}
      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/35 bg-danger/10 px-4 py-3 text-xs text-danger"
        >
          <span className="font-medium">{errorMessage}</span>
          <Button size="sm" variant="outline" onClick={() => loadWorkspace(true)}>
            Retry
          </Button>
        </div>
      )}

      {/* Workspace Header Bar */}
      <div className="ff-ambient-glow flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-[var(--ff-shadow-sm)] sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => navigate(ROUTES.PROFILE)}
            className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-primary/40 bg-primary-subtle text-sm font-bold text-primary-light transition-transform hover:scale-105"
            title="View Profile"
          >
            {avatarSrc && !avatarSrc.startsWith('avatar:') ? (
              <img
                src={avatarSrc}
                alt={displayName}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              displayName.slice(0, 2).toUpperCase()
            )}
          </button>

          <div>
            <p className="text-xs font-medium text-muted">{todayFormatted}</p>
            <h2 className="text-xl font-extrabold tracking-tight text-text sm:text-2xl">
              Welcome back, {displayName}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadWorkspace(true)}
            isLoading={isRefreshing}
            leftIcon={!isRefreshing ? <RefreshCw className="h-3.5 w-3.5" /> : undefined}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate(ROUTES.TIMER)}
            leftIcon={<Play className="h-3.5 w-3.5 fill-current" />}
          >
            Start Focus
          </Button>
        </div>
      </div>

      {/* Focus-Only Garden & Streak Stats */}
      <MeditoFocusStats
        consistencyScore={consistencyScore}
        treesGrown={treesGrown}
        treesWithered={treesWithered}
        currentStreak={streakDays}
        longestStreak={longestStreak}
        totalSessions={totalSessionsCompleted}
        activeFocusDays={activeFocusDays}
        onDetailsClick={() => setStreakModalOpen(true)}
        onTreesGrownClick={() => navigate(ROUTES.GARDEN)}
      />

      <FlowGardenCard
        sessions={recentSessions}
        serverDailyForest={dashboard?.daily_forest}
        treesGrown={treesGrown}
        treesWithered={treesWithered}
        onOpenGarden={() => navigate(ROUTES.GARDEN)}
      />

      <FocusActivityCard sessions={recentSessions} />

      {/* Hero Row: Focus Readiness + Streak & Peak Window Summary */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card
          padding="lg"
          interactive
          onClick={() => navigate(ROUTES.TIMER)}
          className="relative flex flex-col justify-between gap-6 overflow-hidden lg:col-span-2"
        >
          <img
            src="/images/focus-readiness-bg-3d.jpg"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 dark:opacity-90"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-surface via-surface/95 to-surface/75"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <CardEyebrow>Focus Readiness</CardEyebrow>
            <Badge variant={progressPercent >= 100 ? 'success' : 'primary'}>
              {progressPercent}% Target
            </Badge>
          </div>

          <div className="relative z-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tracking-tight text-text ff-tabular">
                  {completedHours}
                </span>
                <span className="text-lg font-medium text-muted">/ {goalHours} hrs</span>
              </div>

              <p
                className={cn(
                  'text-sm font-semibold',
                  remainingMinutes === 0 ? 'text-success' : 'text-primary-light',
                )}
              >
                {remainingMinutes === 0
                  ? 'Daily focus target achieved!'
                  : `${remainingMinutes} min left to reach daily goal`}
              </p>

              <p className="max-w-md text-xs leading-relaxed text-muted">
                {focusMinutesToday} focused minutes logged today across your completed deep work
                intervals. Click to launch the Focus Timer.
              </p>
            </div>

            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center self-center sm:self-auto">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-border"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  className="text-primary transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-lg font-extrabold text-text ff-tabular">
                  {progressPercent}%
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-muted uppercase">
                  Today
                </span>
              </div>
            </div>
          </div>
        </Card>

        <Card padding="lg" className="flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <img
                src="/images/timer-orb-3d.jpg"
                alt="FocusFlow 3D Focus Orb"
                loading="lazy"
                decoding="async"
                className="h-11 w-11 shrink-0 rounded-xl border border-primary/30 object-cover shadow-[var(--ff-shadow-sm)]"
              />
              <div>
                <CardEyebrow>Momentum Summary</CardEyebrow>
                <CardTitle className="mt-0.5">Consistency Pulse</CardTitle>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setStreakModalOpen(true)}>
              Details
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => navigate(ROUTES.GARDEN)}
              className="cursor-pointer rounded-xl border border-[#10B981]/30 bg-surface-variant/60 p-3 text-left transition-colors hover:border-[#10B981]/60 hover:bg-[#10B981]/10"
            >
              <p className="text-[11px] font-semibold text-muted">Trees Grown</p>
              <p className="mt-1 text-lg font-extrabold text-[#10B981] ff-tabular">
                {treesGrown}
              </p>
            </button>
            <div className="rounded-xl border border-border bg-surface-variant/60 p-3">
              <p className="text-[11px] font-semibold text-muted">Total Sessions</p>
              <p className="mt-1 text-lg font-extrabold text-text ff-tabular">
                {totalSessionsCompleted}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface-variant/60 p-3">
              <p className="text-[11px] font-semibold text-muted">Current Streak</p>
              <p className="mt-1 text-lg font-extrabold text-primary-light ff-tabular">
                {streakDays} days
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface-variant/60 p-3">
              <p className="text-[11px] font-semibold text-muted">Best Window</p>
              <p className="mt-1 text-sm font-bold text-primary-light ff-tabular">
                {insights?.best_window || 'Not enough data'}
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={() => navigate(ROUTES.GROOT_AI)}
            leftIcon={<Sparkles className="h-4 w-4 text-primary-light" />}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          >
            Ask Groot AI for Focus Advice
          </Button>
        </Card>
      </div>

      {/* 4 Live KPI Bento Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Focus Time Today"
          value={`${completedHours}h`}
          subtext={`${focusMinutesToday}m today • ${weekFocusMinutes}m this week`}
          icon={<Hourglass className="h-4 w-4" />}
          accent="cyan"
          onClick={() => navigate(ROUTES.FOCUS_ANALYSIS)}
        />
        <StatCard
          label="Tasks Completed"
          value={completedTasksCount}
          subtext={`${pendingTasksCount} pending • ${completionRate}% completion rate`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="success"
          onClick={() => navigate(ROUTES.TASKS)}
        />
        <StatCard
          label="Habits Today"
          value={`${habitsDoneToday}/${habits.length}`}
          subtext={`${totalHabitsCompleted} lifetime habit check-ins`}
          icon={<Repeat className="h-4 w-4" />}
          accent="primary"
          onClick={() => navigate(ROUTES.HABITS)}
        />
        <StatCard
          label="Distraction Log"
          value={distractionEvents}
          subtext={
            distractionEvents > 0
              ? `${distractionPerSession}/session • Top: ${topDistractionCategory}`
              : 'Zero logged interruptions'
          }
          icon={<ShieldAlert className="h-4 w-4" />}
          accent="coral"
          onClick={() => navigate(ROUTES.DISTRACTION_ANALYSIS)}
        />
      </div>

      {/* 7-Day Trend Chart + Today's Priorities */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <FocusTrendChart
            data={dailyChartData}
            weekFocusMinutes={weekFocusMinutes}
            dailyGoalMinutes={focusGoalMinutes}
            bestWindow={insights?.best_window}
            onStartFocus={() => navigate(ROUTES.TIMER)}
          />
        </div>

        <Card padding="lg" className="flex flex-col justify-between gap-4 lg:col-span-5">
          <CardHeader className="mb-0">
            <div>
              <CardEyebrow>Execution Queue</CardEyebrow>
              <CardTitle className="mt-1">Today&apos;s Priorities</CardTitle>
              <CardDescription>{pendingTasksCount} open tasks in your workspace</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(ROUTES.TASKS)}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Manage
            </Button>
          </CardHeader>

          {priorityTasks.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5 text-success" />}
              title="All priorities completed"
              description="Your active queue is clear. Create a new task to plan your next sprint."
              actionLabel="Open Tasks"
              onAction={() => navigate(ROUTES.TASKS)}
            />
          ) : (
            <div className="space-y-2.5">
              {priorityTasks.slice(0, 3).map((task) => {
                const busy = Boolean(togglingTaskIds[task.id]);
                return (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-variant/50 px-3.5 py-3 transition-colors hover:border-border-strong"
                  >
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleTask(task.id)}
                      aria-label={`Mark "${task.title}" complete`}
                      className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border border-muted text-transparent transition-colors hover:border-primary hover:bg-primary-subtle disabled:opacity-50"
                    >
                      <Check className="h-3 w-3" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-text">{task.title}</p>
                      <p className="truncate text-xs text-muted">
                        {task.category || 'General'}
                        {task.due_date ? ` • Due ${task.due_date}` : ''}
                      </p>
                    </div>

                    <PriorityBadge priority={task.priority} />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Habit Rhythm Matrix */}
      <Card padding="lg" className="space-y-4">
        <CardHeader className="mb-0">
          <div>
            <CardEyebrow>Daily Routines</CardEyebrow>
            <CardTitle className="mt-1">Habit Rhythm Matrix</CardTitle>
            <CardDescription>
              Tap a habit card to check it off for today and update your streak.
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(ROUTES.HABITS)}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          >
            View Habits
          </Button>
        </CardHeader>

        {habits.length === 0 ? (
          <EmptyState
            icon={<Repeat className="h-5 w-5" />}
            title="No habits tracked yet"
            description="Create daily or weekly habits to track consistency alongside your focus sessions."
            actionLabel="Build a Habit"
            onAction={() => navigate(ROUTES.HABITS)}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {habits.map((habit) => {
              const busy = Boolean(togglingHabitIds[habit.id]);
              return (
                <button
                  key={habit.id}
                  type="button"
                  disabled={busy}
                  onClick={() => handleToggleHabit(habit.id)}
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all',
                    habit.is_completed_today
                      ? 'border-primary bg-primary-subtle'
                      : 'border-border bg-surface-variant/50 hover:border-border-strong',
                    busy && 'opacity-60',
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text">{habit.title}</p>
                    <p className="mt-0.5 text-xs text-muted ff-tabular">
                      {habit.streak_count}d streak • {habit.frequency}
                    </p>
                  </div>

                  <span
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors',
                      habit.is_completed_today
                        ? 'border-primary bg-primary text-white'
                        : 'border-border-strong bg-surface text-muted',
                    )}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {/* Recent Focus Sessions Table + Quick Navigation Shortcuts */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardEyebrow>Activity Log</CardEyebrow>
            <h3 className="text-lg font-bold text-text">Recent Focus Sessions</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(ROUTES.INSIGHTS)}
              leftIcon={<BarChart3 className="h-3.5 w-3.5" />}
            >
              Full Insights
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(ROUTES.TIMER)}
              leftIcon={<Clock className="h-3.5 w-3.5" />}
            >
              Open Timer
            </Button>
          </div>
        </div>

        <DataTable
          columns={sessionColumns}
          data={recentSessions}
          rowKey={(row) => row.id}
          emptyMessage="No focus sessions recorded yet. Start a deep work sprint to populate your history."
          onRowClick={() => navigate(ROUTES.TIMER)}
        />
      </div>

      <StreakModal
        open={streakModalOpen}
        onClose={() => setStreakModalOpen(false)}
        consistencyScore={consistencyScore}
        treesGrown={treesGrown}
        treesWithered={treesWithered}
        currentStreak={streakDays}
        longestStreak={longestStreak}
        totalSessions={totalSessionsCompleted}
        totalFocusMinutes={totalFocusMinutes}
      />
    </div>
  );
}
