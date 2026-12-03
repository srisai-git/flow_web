import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Flame,
  Plus,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardHeader,
  CardTitle,
  DataTable,
  Input,
  InsightsSkeleton,
  Modal,
  SegmentedControl,
  Select,
  StatCard,
  type TableColumn,
} from '@/components';
import { useAuth, useToast } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import { focusService, getErrorMessage, insightsService } from '@/services';
import type { DistractionLogItem, FocusSessionRecord, InsightsData } from '@/types';
import { cn } from '@/utils';
import { FocusTrendChart } from './dashboard/FocusTrendChart';

type InsightsTab = 'overview' | 'focus' | 'distractions';

const DISTRACTION_CATEGORIES = [
  'Social Media',
  'Notifications',
  'Messaging / Email',
  'Browser Tabs',
  'Environment',
  'Other',
] as const;

export function InsightsPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const activeTab: InsightsTab = pathname.startsWith(ROUTES.DISTRACTION_ANALYSIS)
    ? 'distractions'
    : pathname.startsWith(ROUTES.FOCUS_ANALYSIS)
      ? 'focus'
      : 'overview';

  const [insights, setInsights] = useState<InsightsData | null>(null);
  const [sessions, setSessions] = useState<FocusSessionRecord[]>([]);
  const [distractions, setDistractions] = useState<DistractionLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Log distraction modal
  const [logOpen, setLogOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [category, setCategory] = useState<string>('Social Media');
  const [durationSeconds, setDurationSeconds] = useState('30');
  const [isLogging, setIsLogging] = useState(false);

  const loadAnalytics = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setErrorMessage(null);
    const [insRes, sessRes, distRes] = await Promise.allSettled([
      insightsService.getInsights(userId),
      focusService.getSessions(userId, 30),
      focusService.getDistractions(userId, 50),
    ]);

    if (insRes.status === 'fulfilled') {
      setInsights(insRes.value);
    } else {
      setErrorMessage(getErrorMessage(insRes.reason, 'Failed to load productivity insights.'));
    }

    if (sessRes.status === 'fulfilled') {
      setSessions(sessRes.value);
    }
    if (distRes.status === 'fulfilled') {
      setDistractions(distRes.value);
    }
    setIsLoading(false);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    Promise.allSettled([
      insightsService.getInsights(userId),
      focusService.getSessions(userId, 30),
      focusService.getDistractions(userId, 50),
    ]).then(([insRes, sessRes, distRes]) => {
      if (!active) return;
      if (insRes.status === 'fulfilled') {
        setInsights(insRes.value);
        setErrorMessage(null);
      } else {
        setErrorMessage(getErrorMessage(insRes.reason, 'Failed to load productivity insights.'));
      }
      if (sessRes.status === 'fulfilled') setSessions(sessRes.value);
      if (distRes.status === 'fulfilled') setDistractions(distRes.value);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleTabChange = (next: InsightsTab) => {
    if (next === 'focus') navigate(ROUTES.FOCUS_ANALYSIS);
    else if (next === 'distractions') navigate(ROUTES.DISTRACTION_ANALYSIS);
    else navigate(ROUTES.INSIGHTS);
  };

  const handleLogDistraction = async () => {
    if (!userId || !reason.trim()) return;
    setIsLogging(true);
    try {
      await focusService.logDistraction({
        user_id: userId,
        reason: reason.trim(),
        category,
        duration_seconds: Math.max(0, Number(durationSeconds) || 0),
      });
      showToast({ variant: 'success', title: 'Distraction logged' });
      setLogOpen(false);
      setReason('');
      await loadAnalytics();
    } catch (err) {
      showToast({ variant: 'error', title: 'Failed to log', description: getErrorMessage(err) });
    } finally {
      setIsLogging(false);
    }
  };

  const sessionColumns = useMemo<Array<TableColumn<FocusSessionRecord>>>(
    () => [
      {
        key: 'title',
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
          <Badge variant={row.status === 'completed' ? 'success' : 'warning'}>{row.status}</Badge>
        ),
      },
      {
        key: 'started',
        header: 'Started At',
        align: 'right',
        render: (row) => <span className="text-xs text-muted">{row.started_at}</span>,
      },
    ],
    [],
  );

  const distractionColumns = useMemo<Array<TableColumn<DistractionLogItem>>>(
    () => [
      {
        key: 'reason',
        header: 'Interruption Reason',
        render: (row) => <span className="font-medium text-text">{row.reason}</span>,
      },
      {
        key: 'category',
        header: 'Category',
        render: (row) => <Badge variant="danger">{row.category || 'Other'}</Badge>,
      },
      {
        key: 'duration',
        header: 'Duration',
        align: 'right',
        render: (row) => (
          <span className="font-mono text-xs text-muted ff-tabular">{row.duration_seconds}s</span>
        ),
      },
      {
        key: 'created',
        header: 'Logged',
        align: 'right',
        render: (row) => <span className="text-xs text-muted">{row.created_at}</span>,
      },
    ],
    [],
  );

  if (isLoading && !insights) {
    return <InsightsSkeleton />;
  }

  const todayMins = Number(insights?.today_focus_minutes ?? 0);
  const weekMins = Number(insights?.week_focus_minutes ?? 0);
  const goalMins = Number(insights?.daily_focus_goal_minutes ?? 240);
  const goalPct = Number(insights?.daily_goal_progress_percent ?? 0);
  const currentStreak = Number(insights?.current_streak_days ?? 0);
  const longestStreak = Number(insights?.longest_streak_days ?? 0);
  const totalSessions = Number(insights?.total_sessions ?? 0);
  const completionRate = Number(insights?.tasks_summary?.completion_rate_percent ?? 0);
  const completedTasks = Number(insights?.tasks_summary?.completed_tasks ?? 0);
  const totalTasks = Number(insights?.tasks_summary?.total_tasks ?? 0);
  const distSummary = insights?.distractions_summary;
  const hourlyData = insights?.hourly_focus_data ?? [];
  const maxHourMins = Math.max(...hourlyData.map((h) => Number(h.minutes || 0)), 15);
  const monthly = insights?.monthly_summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          value={activeTab}
          onChange={handleTabChange}
          options={[
            { value: 'overview', label: 'Overview' },
            { value: 'focus', label: 'Focus Time' },
            { value: 'distractions', label: 'Distractions' },
          ]}
        />

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadAnalytics}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
          {activeTab === 'distractions' && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setLogOpen(true)}
            >
              Log Distraction
            </Button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-center justify-between rounded-2xl border border-danger/35 bg-danger/10 px-4 py-3 text-xs text-danger">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4" />
            {errorMessage}
          </span>
          <Button size="sm" variant="outline" onClick={loadAnalytics}>
            Retry
          </Button>
        </div>
      )}

      {/* Top KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's Focus"
          value={`${todayMins}m`}
          subtext={`${goalPct}% of ${goalMins}m daily goal`}
          icon={<Clock className="h-4 w-4" />}
          accent="cyan"
        />
        <StatCard
          label="7-Day Total"
          value={`${(weekMins / 60).toFixed(1)}h`}
          subtext={`${totalSessions} completed sessions this week`}
          icon={<BarChart3 className="h-4 w-4" />}
          accent="primary"
        />
        <StatCard
          label="Focus Streak"
          value={`${currentStreak}d`}
          subtext={`Longest: ${longestStreak}d`}
          icon={<Flame className="h-4 w-4" />}
          accent="warning"
        />
        <StatCard
          label="Task Completion"
          value={`${completionRate}%`}
          subtext={`${completedTasks}/${totalTasks} tasks completed`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="success"
        />
      </div>

      {activeTab === 'overview' && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <FocusTrendChart
              data={insights?.daily_chart_data ?? []}
              weekFocusMinutes={weekMins}
              dailyGoalMinutes={goalMins}
              bestWindow={insights?.best_window}
              onStartFocus={() => navigate(ROUTES.TIMER)}
            />
          </div>

          <Card padding="lg" className="space-y-4 lg:col-span-5">
            <CardHeader className="mb-0">
              <div>
                <CardEyebrow>4-Week Consistency</CardEyebrow>
                <CardTitle className="mt-1">Monthly Momentum</CardTitle>
                <CardDescription>
                  {monthly?.four_week_focus_hours ?? 0} hrs focused •{' '}
                  {monthly?.active_days_count ?? 0} active days •{' '}
                  {monthly?.four_week_tasks_done ?? 0} tasks done
                </CardDescription>
              </div>
            </CardHeader>

            <div className="space-y-3 pt-1">
              {(monthly?.weekly_active_days ?? []).map((wk) => {
                const pct = Math.min(100, Math.round((wk.active_days / 7) * 100));
                return (
                  <div key={wk.week_label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-text">{wk.week_label}</span>
                      <span className="font-mono text-muted ff-tabular">
                        {wk.active_days}/7 active days
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-variant">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'focus' && (
        <div className="space-y-6">
          <Card padding="lg" className="space-y-4">
            <CardHeader className="mb-0">
              <div>
                <CardEyebrow>Peak Performance</CardEyebrow>
                <CardTitle className="mt-1">Hourly Focus Distribution</CardTitle>
                <CardDescription>
                  Best observed window: {insights?.best_window || 'Not enough data yet'}
                </CardDescription>
              </div>
            </CardHeader>

            <div className="grid h-44 grid-cols-6 items-end gap-3 pt-3">
              {hourlyData.map((slot) => {
                const mins = Number(slot.minutes || 0);
                const pct = Math.round((mins / maxHourMins) * 100);
                return (
                  <div
                    key={slot.hour}
                    className="flex h-full flex-col items-center justify-end gap-2"
                  >
                    <span className="font-mono text-[11px] font-semibold text-muted ff-tabular">
                      {mins}m
                    </span>
                    <div className="flex h-28 w-full max-w-[44px] items-end rounded-xl border border-border bg-surface-variant/60 p-1">
                      <div
                        className={cn(
                          'w-full rounded-lg transition-all duration-500',
                          mins > 0 ? 'bg-cyan' : 'bg-transparent',
                        )}
                        style={{ height: `${mins > 0 ? Math.max(pct, 8) : 0}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-muted">
                      {slot.hour}:00
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>

          <DataTable
            columns={sessionColumns}
            data={sessions}
            rowKey={(row) => row.id}
            emptyMessage="No focus sessions recorded yet."
          />
        </div>
      )}

      {activeTab === 'distractions' && (
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-12">
            <Card padding="lg" className="space-y-4 lg:col-span-5">
              <CardHeader className="mb-0">
                <div>
                  <CardEyebrow>Attention Shield</CardEyebrow>
                  <CardTitle className="mt-1">Category Breakdown</CardTitle>
                  <CardDescription>
                    {distSummary?.total_events ?? 0} total events •{' '}
                    {distSummary?.per_session_rate ?? 0} per session • Top:{' '}
                    {distSummary?.top_category ?? 'None'}
                  </CardDescription>
                </div>
                <ShieldAlert className="h-5 w-5 text-danger" />
              </CardHeader>

              <div className="space-y-3">
                {(distSummary?.categories ?? []).map((cat) => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-text">{cat.category}</span>
                      <span className="font-mono text-muted ff-tabular">
                        {cat.count} ({cat.percent}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-variant">
                      <div
                        className="h-full rounded-full bg-danger/80 transition-all duration-500"
                        style={{ width: `${cat.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <div className="lg:col-span-7">
              <DataTable
                columns={distractionColumns}
                data={distractions}
                rowKey={(row) => row.id}
                emptyMessage="No distractions logged yet. Stay focused!"
              />
            </div>
          </div>
        </div>
      )}

      <Modal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        eyebrow="Attention Shield"
        title="Log Distraction"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setLogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={isLogging}
              disabled={!reason.trim()}
              onClick={handleLogDistraction}
            >
              Save Log
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={DISTRACTION_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <Input
            label="Reason"
            placeholder="e.g. Checked phone notifications"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Input
            label="Duration (seconds)"
            type="number"
            min={0}
            value={durationSeconds}
            onChange={(e) => setDurationSeconds(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
