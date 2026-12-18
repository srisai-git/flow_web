import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Tag,
  TreePine,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  DailyTreeStageSvg,
  IsometricForestIsland,
  Modal,
  Skeleton,
  applySessionToParts,
  bundledRewardLabel,
  formatForestDayLabel,
  groupDailyForestTrees,
  resolveDayTreeParts,
} from '@/components';
import { useAuth, useTimer } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import { dashboardService, focusService, getErrorMessage } from '@/services';
import type { DailyForestTree, DashboardData, FocusSessionRecord } from '@/types';
import { cn } from '@/utils';

type GardenFilter = 'all' | 'grown' | 'withered';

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

export function FlowGardenPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id ?? 0;

  const {
    mode,
    focusMinutes,
    totalSeconds,
    remainingSeconds,
    isRunning,
    strictMode,
    hasSessionViolation,
    violationReason,
    selectedActivity,
    isMidBreakActive,
    midBreakRemainingSeconds,
    latestFocusStats,
  } = useTimer();

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [sessions, setSessions] = useState<FocusSessionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [filter, setFilter] = useState<GardenFilter>('all');
  const [selectedDayTree, setSelectedDayTree] = useState<DailyForestTree | null>(null);

  const loadGardenData = useCallback(
    async (silent = false) => {
      if (!userId) return;
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);
      try {
        const [dashRes, sessionsRes] = await Promise.all([
          dashboardService.getDashboard(userId),
          focusService.getRecentSessions(userId, 120),
        ]);
        setDashboard(dashRes.data ?? null);
        setSessions(sessionsRes);
      } catch (err) {
        setErrorMessage(getErrorMessage(err, 'Unable to load Flow Garden data.'));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [userId],
  );

  useEffect(() => {
    void loadGardenData(false);

    const handleWorkspaceUpdated = () => {
      void loadGardenData(true);
    };

    window.addEventListener('ff:workspace-updated', handleWorkspaceUpdated);
    window.addEventListener('ff:focus-stats-updated', handleWorkspaceUpdated);
    window.addEventListener('focus', handleWorkspaceUpdated);

    return () => {
      window.removeEventListener('ff:workspace-updated', handleWorkspaceUpdated);
      window.removeEventListener('ff:focus-stats-updated', handleWorkspaceUpdated);
      window.removeEventListener('focus', handleWorkspaceUpdated);
    };
  }, [loadGardenData]);

  const { todayTree, pastTrees } = useMemo(
    () =>
      groupDailyForestTrees(
        sessions,
        latestFocusStats?.daily_forest ?? dashboard?.daily_forest,
      ),
    [dashboard?.daily_forest, latestFocusStats?.daily_forest, sessions],
  );

  const grownDaysCount = useMemo(
    () => pastTrees.filter((t) => t.stage > 0 && t.status !== 'withered').length,
    [pastTrees],
  );
  const witheredDaysCount = useMemo(
    () => pastTrees.filter((t) => t.stage < 0 || t.status === 'withered').length,
    [pastTrees],
  );

  const treesGrown = Number(
    latestFocusStats?.trees_grown ?? dashboard?.trees_grown ?? dashboard?.total_sessions_completed ?? 0,
  );
  const treesWithered = Number(
    latestFocusStats?.trees_withered ?? dashboard?.trees_withered ?? 0,
  );

  const completedFocusMinutes = useMemo(() => {
    const backendTotal = Number(dashboard?.total_focus_minutes ?? 0);
    if (backendTotal > 0) return backendTotal;
    return (
      todayTree.total_minutes +
      pastTrees.reduce((acc, t) => acc + Number(t.total_minutes || 0), 0)
    );
  }, [dashboard?.total_focus_minutes, pastTrees, todayTree.total_minutes]);

  const totalFocusHoursLabel = useMemo(() => {
    const hrs = Math.floor(completedFocusMinutes / 60);
    const mins = completedFocusMinutes % 60;
    if (hrs === 0) return `${mins}m`;
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  }, [completedFocusMinutes]);

  const filteredPastTrees = useMemo(() => {
    if (filter === 'grown') {
      return pastTrees.filter((t) => t.stage > 0 && t.status !== 'withered');
    }
    if (filter === 'withered') {
      return pastTrees.filter((t) => t.stage < 0 || t.status === 'withered');
    }
    return pastTrees;
  }, [filter, pastTrees]);

  const isSessionActive =
    mode === 'focus' &&
    (isRunning || isMidBreakActive || (totalSeconds > 0 && remainingSeconds < totalSeconds));

  const liveProgress =
    totalSeconds > 0 ? Math.min(1, Math.max(0, (totalSeconds - remainingSeconds) / totalSeconds)) : 0;
  const liveProgressPct = Math.round(liveProgress * 100);
  const baseTodayParts = useMemo(() => {
    const derived = resolveDayTreeParts(todayTree);
    return {
      stems_count: Math.max(
        derived.stems_count,
        Number(latestFocusStats?.today_stems_count ?? dashboard?.today_stems_count ?? 0),
      ),
      branches_count: Math.max(
        derived.branches_count,
        Number(latestFocusStats?.today_branches_count ?? dashboard?.today_branches_count ?? 0),
      ),
      leaves_count: Math.max(
        derived.leaves_count,
        Number(latestFocusStats?.today_leaves_count ?? dashboard?.today_leaves_count ?? 0),
      ),
      fruits_count: Math.max(
        derived.fruits_count,
        Number(latestFocusStats?.today_fruits_count ?? dashboard?.today_fruits_count ?? 0),
      ),
      withered_count: Math.max(
        derived.withered_count,
        Number(latestFocusStats?.today_withered_count ?? dashboard?.today_withered_count ?? 0),
      ),
    };
  }, [dashboard, latestFocusStats, todayTree]);

  const activeDurationMins = totalSeconds > 0 ? Math.round(totalSeconds / 60) : focusMinutes;
  const displayParts = useMemo(() => {
    if (!isSessionActive) return baseTodayParts;
    return applySessionToParts(baseTodayParts, activeDurationMins, !hasSessionViolation);
  }, [activeDurationMins, baseTodayParts, hasSessionViolation, isSessionActive]);

  const heroHeadline = hasSessionViolation
    ? 'Withered Leaf Added — Strict Focus Interrupted'
    : isSessionActive
      ? `Growing: ${bundledRewardLabel(activeDurationMins)}`
      : `Today's Live Tree • ${todayTree.total_minutes}m focused`;

  if (isLoading && !dashboard && sessions.length === 0) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/35 bg-danger/10 px-4 py-3 text-xs text-danger"
        >
          <span className="font-medium">{errorMessage}</span>
          <Button size="sm" variant="outline" onClick={() => loadGardenData(true)}>
            Retry
          </Button>
        </div>
      )}

      {/* Part 1: Today's Progressive 5-Stage Vector Tree Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#8B5CF6]/35 bg-[#070510] p-6 text-white shadow-2xl sm:p-8">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#10B981]/12 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#7C3AED]/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#8B5CF6]/20 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#10B981]/35 bg-[#10B981]/15 text-[#10B981]">
              <TreePine className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold tracking-[0.14em] text-[#A78BFA] uppercase">
                Virtual Forest
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight text-white">Flow Garden</h2>
              <p className="text-xs text-slate-400">
                Today&apos;s progressive 5-stage tree &amp; permanent forest of previous days
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              size="sm"
              variant="outline"
              className="border-[#8B5CF6]/35 bg-[#12101E] text-[#C4B5FD] hover:bg-[#1B1730]"
              onClick={() => loadGardenData(true)}
              isLoading={isRefreshing}
              leftIcon={!isRefreshing ? <RefreshCw className="h-3.5 w-3.5" /> : undefined}
            >
              Refresh
            </Button>

            <Button
              size="sm"
              variant="primary"
              className="bg-[#10B981] text-[#051B14] hover:bg-[#059669] hover:text-white"
              onClick={() => navigate(ROUTES.TIMER)}
              leftIcon={<Play className="h-3.5 w-3.5 fill-current" />}
            >
              {isSessionActive ? 'Open Focus Timer' : 'Start Focus Session'}
            </Button>
          </div>
        </div>

        <div className="relative z-10 mt-6 grid items-center gap-8 lg:grid-cols-12">
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <div
              className={cn(
                'relative flex h-60 w-60 items-center justify-center rounded-full border transition-colors',
                hasSessionViolation
                  ? 'border-amber-500/45 bg-amber-950/25 shadow-[0_0_50px_rgba(245,158,11,0.16)]'
                  : 'border-[#10B981]/35 bg-[#100D1D] shadow-[0_0_60px_rgba(16,185,129,0.14)]',
              )}
            >
              <DailyTreeStageSvg
                parts={displayParts}
                isWithered={false}
                size={172}
              />
              <span
                className={cn(
                  'absolute -bottom-3 rounded-full border px-3.5 py-1 text-[11px] font-bold tracking-wide uppercase shadow-md',
                  hasSessionViolation
                    ? 'border-amber-500/50 bg-[#1B120B] text-amber-300'
                    : 'border-[#10B981]/45 bg-[#0A1F18] text-[#10B981]',
                )}
              >
                {hasSessionViolation
                  ? 'Withered'
                  : isSessionActive
                    ? bundledRewardLabel(activeDurationMins)
                    : `${todayTree.total_minutes}m today`}
              </span>
            </div>
          </div>

          <div className="space-y-4 text-center lg:col-span-7 lg:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold',
                  isSessionActive
                    ? hasSessionViolation
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                      : 'border-[#10B981]/40 bg-[#10B981]/15 text-[#10B981]'
                    : 'border-[#8B5CF6]/40 bg-[#7C3AED]/20 text-[#C4B5FD]',
                )}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isSessionActive ? "Today's Live Growth Active" : "Today's 5-Stage Tree"}
              </span>

              {isSessionActive && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/35 bg-[#12101E] px-3 py-1 text-xs font-semibold text-[#C4B5FD]">
                  <Tag className="h-3 w-3" />
                  {selectedActivity}
                </span>
              )}

              {isSessionActive && strictMode && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/35 bg-[#12101E] px-3 py-1 text-xs font-semibold text-[#A78BFA]">
                  <ShieldAlert className="h-3 w-3" />
                  Strict Focus
                </span>
              )}
            </div>

            <div>
              <h3 className="text-2xl font-extrabold text-white sm:text-3xl">{heroHeadline}</h3>

              {isSessionActive ? (
                <div className="mt-2 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-center gap-3 lg:justify-start">
                    <span className="font-mono text-4xl font-extrabold tracking-tight text-white ff-tabular">
                      {formatClock(remainingSeconds)}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      {isMidBreakActive
                        ? `Micro-break active (${formatClock(midBreakRemainingSeconds)} left)`
                        : isRunning
                          ? `${liveProgressPct}% of current sprint • Keep going for Stage 5`
                          : 'Session paused'}
                    </span>
                  </div>

                  {!hasSessionViolation && (
                    <div className="mx-auto max-w-md lg:mx-0">
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#161326]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#10B981] transition-all duration-500"
                          style={{ width: `${liveProgressPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {hasSessionViolation && (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/45 bg-amber-950/35 px-4 py-3 text-left text-xs text-amber-200">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <div>
                        <p className="font-bold text-amber-300">
                          Your tree withered because you left Flow during Strict Focus.
                        </p>
                        {violationReason && (
                          <p className="mt-0.5 text-amber-200/80">{violationReason}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
                  Every clean minute today advances your tree through 5 botanical stages (1m Sprout
                  → 10m Stem → 25m Leaves → 45m Branches → 60m+ Full Fruit Tree). At midnight, it
                  joins your permanent forest below.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1 lg:justify-start">
              <Button
                variant="primary"
                className="bg-[#7C3AED] text-white hover:bg-[#6D28D9]"
                onClick={() => navigate(ROUTES.TIMER)}
                leftIcon={<Play className="h-4 w-4 fill-current" />}
              >
                {isSessionActive ? 'Return to Timer' : 'Start Focus Session'}
              </Button>
              <Button
                variant="outline"
                className="border-[#8B5CF6]/35 bg-[#12101E] text-[#C4B5FD] hover:bg-[#1B1730]"
                onClick={() => navigate(ROUTES.DASHBOARD)}
              >
                Back to Dashboard
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Summary Strip */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-[#10B981]/30 bg-[#070510] p-5 text-white shadow-md">
          <div>
            <p className="text-xs font-semibold text-slate-400">Trees Grown</p>
            <p className="mt-1 text-3xl font-extrabold text-[#10B981] ff-tabular">{treesGrown}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">{grownDaysCount} past days green</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#10B981]/35 bg-[#10B981]/15 text-[#10B981]">
            <TreePine className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-amber-500/30 bg-[#070510] p-5 text-white shadow-md">
          <div>
            <p className="text-xs font-semibold text-slate-400">Trees Withered</p>
            <p className="mt-1 text-3xl font-extrabold text-amber-400 ff-tabular">
              {treesWithered}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {witheredDaysCount} withered past days
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/15 text-amber-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#8B5CF6]/35 bg-[#070510] p-5 text-white shadow-md">
          <div>
            <p className="text-xs font-semibold text-slate-400">Total Focus Hours</p>
            <p className="mt-1 text-3xl font-extrabold text-[#C4B5FD] ff-tabular">
              {totalFocusHoursLabel}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {completedFocusMinutes} clean focus minutes
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#8B5CF6]/40 bg-[#7C3AED]/20 text-[#C4B5FD]">
            <Clock className="h-5 w-5" />
          </div>
        </div>
      </section>

      {/* Part 2: Past Days on Isometric Forest Base */}
      <section className="rounded-3xl border border-[#8B5CF6]/30 bg-[#070510] p-5 text-white shadow-xl sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#A78BFA] uppercase">
              Previous Days Collection
            </p>
            <h3 className="text-lg font-extrabold text-white">Isometric Forest Base</h3>
            <p className="text-xs text-slate-400">
              Hover or click any past day&apos;s tree to inspect Date, Total Focus Minutes, Stage
              Reached, and Status
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#8B5CF6]/25 bg-[#100D1D] p-1">
            {(
              [
                { id: 'all', label: `All (${pastTrees.length})` },
                { id: 'grown', label: `Healthy (${grownDaysCount})` },
                { id: 'withered', label: `Withered (${witheredDaysCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                  filter === tab.id
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-400 hover:text-white',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <IsometricForestIsland
          pastTrees={filteredPastTrees}
          onSelectDayTree={(tree) => setSelectedDayTree(tree)}
        />
      </section>

      {/* Past Day Tree Detail Modal */}
      <Modal
        open={selectedDayTree !== null}
        onClose={() => setSelectedDayTree(null)}
        eyebrow="Past Day Forest Record"
        title={selectedDayTree ? formatForestDayLabel(selectedDayTree.date) : 'Day Details'}
        description={
          selectedDayTree
            ? selectedDayTree.stage > 0 && selectedDayTree.status !== 'withered'
              ? `Stage ${selectedDayTree.stage}: ${selectedDayTree.stage_label}`
              : 'Withered due to interrupted strict focus'
            : undefined
        }
        size="sm"
        footer={
          <Button variant="primary" onClick={() => setSelectedDayTree(null)}>
            Close
          </Button>
        }
      >
        {selectedDayTree && (() => {
          const healthy = selectedDayTree.stage > 0 && selectedDayTree.status !== 'withered';
          const selectedParts = resolveDayTreeParts(selectedDayTree);
          return (
            <div className="space-y-4">
              <div
                className={cn(
                  'flex flex-col items-center justify-center gap-2 rounded-2xl border p-5 text-center',
                  healthy
                    ? 'border-[#10B981]/35 bg-[#070510]'
                    : 'border-amber-500/40 bg-[#070510]',
                )}
              >
                <DailyTreeStageSvg
                  parts={selectedParts}
                  isWithered={!healthy}
                  size={112}
                />
                <Badge variant={healthy ? 'success' : 'warning'}>
                  {healthy ? (
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Grown Cleanly
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Withered
                    </span>
                  )}
                </Badge>
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-variant/45 px-3.5 py-2.5">
                  <span className="flex items-center gap-2 text-xs font-medium text-muted">
                    <CalendarClock className="h-3.5 w-3.5 text-primary-light" />
                    Date
                  </span>
                  <span className="font-semibold text-text">
                    {formatForestDayLabel(selectedDayTree.date)}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-variant/45 px-3.5 py-2.5">
                  <span className="flex items-center gap-2 text-xs font-medium text-muted">
                    <Clock className="h-3.5 w-3.5 text-primary-light" />
                    Total Focus Minutes
                  </span>
                  <span className="font-mono font-bold text-text ff-tabular">
                    {selectedDayTree.total_minutes} mins
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-variant/45 px-3.5 py-2.5">
                  <span className="flex items-center gap-2 text-xs font-medium text-muted">
                    <TreePine className="h-3.5 w-3.5 text-primary-light" />
                    Status
                  </span>
                  <span className="font-semibold text-text">
                    {healthy
                      ? `Grown (${selectedDayTree.clean_sessions} clean ${selectedDayTree.clean_sessions === 1 ? 'sprint' : 'sprints'})`
                      : `Withered (${selectedDayTree.withered_sessions} interrupted)`}
                  </span>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
