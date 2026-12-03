import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Flame,
  Plus,
  Repeat,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  SegmentedControl,
  Select,
  StatCard,
  TasksSkeleton,
} from '@/components';
import { useAuth, useToast } from '@/hooks';
import { getErrorMessage, habitService } from '@/services';
import type { HabitItem, HabitUserStats } from '@/types';
import { cn } from '@/utils';

type HabitViewTab = 'routine' | 'insights';

const HABIT_ICONS = [
  { value: 'bolt', label: 'Energy / Bolt' },
  { value: 'code', label: 'Coding' },
  { value: 'book', label: 'Reading / Study' },
  { value: 'fitness', label: 'Fitness' },
  { value: 'water', label: 'Hydration' },
  { value: 'target', label: 'Deep Focus' },
  { value: 'star', label: 'General' },
  { value: 'night', label: 'Evening Wind-down' },
];

export function HabitsSection() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [stats, setStats] = useState<HabitUserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [viewTab, setViewTab] = useState<HabitViewTab>('routine');

  // Create habit modal
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('bolt');
  const [frequency, setFrequency] = useState('Daily');
  const [formError, setFormError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<HabitItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadHabits = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await habitService.getHabits(userId);
      setHabits(res.habits);
      setStats(res.userStats);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to load habits.'));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    habitService
      .getHabits(userId)
      .then((res) => {
        if (!active) return;
        setHabits(res.habits);
        setStats(res.userStats);
        setErrorMessage(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(getErrorMessage(err, 'Failed to load habits.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleCreateHabit = async () => {
    if (!userId) return;
    if (title.trim().length < 2) {
      setFormError('Habit title must be at least 2 characters.');
      return;
    }
    setFormError(null);
    setIsCreating(true);
    try {
      await habitService.createHabit({
        user_id: userId,
        title: title.trim(),
        icon,
        frequency,
      });
      window.dispatchEvent(new Event('ff:workspace-updated'));
      showToast({ variant: 'success', title: 'Habit created', description: title.trim() });
      setCreateOpen(false);
      setTitle('');
      await loadHabits();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not create habit.'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleHabit = async (habit: HabitItem) => {
    if (!userId) return;
    const nextCompleted = !habit.is_completed_today;
    setHabits((prev) =>
      prev.map((h) =>
        h.id === habit.id
          ? {
              ...h,
              is_completed_today: nextCompleted,
              streak_count: nextCompleted
                ? h.streak_count + 1
                : Math.max(0, h.streak_count - 1),
            }
          : h,
      ),
    );
    try {
      await habitService.toggleHabit({ user_id: userId, habit_id: habit.id });
      window.dispatchEvent(new Event('ff:workspace-updated'));
      await loadHabits();
    } catch (err) {
      showToast({ variant: 'error', title: 'Update failed', description: getErrorMessage(err) });
      await loadHabits();
    }
  };

  const handleDeleteHabit = async () => {
    if (!userId || !deleteTarget) return;
    setIsDeleting(true);
    try {
      await habitService.deleteHabit({ user_id: userId, habit_id: deleteTarget.id });
      setHabits((prev) => prev.filter((h) => h.id !== deleteTarget.id));
      window.dispatchEvent(new Event('ff:workspace-updated'));
      showToast({ variant: 'info', title: 'Habit deleted', description: deleteTarget.title });
      setDeleteTarget(null);
      await loadHabits();
    } catch (err) {
      showToast({ variant: 'error', title: 'Delete failed', description: getErrorMessage(err) });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Stats Row */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Habit Streak"
            value={`${stats.current_streak_days}d`}
            subtext={`Best: ${stats.longest_streak_days}d`}
            icon={<Flame className="h-4 w-4" />}
            accent="warning"
          />
          <StatCard
            label="7-Day Consistency"
            value={`${stats.avg_consistency_percent}%`}
            subtext="Rolling weekly completion rate"
            icon={<TrendingUp className="h-4 w-4" />}
            accent="success"
          />
          <StatCard
            label="Total Check-Ins"
            value={stats.total_habits_completed}
            subtext="All-time logged completions"
            icon={<Check className="h-4 w-4" />}
            accent="primary"
          />
          <StatCard
            label="Active Habits"
            value={habits.length}
            subtext={`${habits.filter((h) => h.is_completed_today).length} completed today`}
            icon={<Repeat className="h-4 w-4" />}
            accent="cyan"
          />
        </div>
      )}

      {/* Controls */}
      <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          value={viewTab}
          onChange={setViewTab}
          options={[
            { value: 'routine', label: 'Daily Routine' },
            { value: 'insights', label: 'Consistency Charts' },
          ]}
        />

        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => {
            setFormError(null);
            setTitle('');
            setCreateOpen(true);
          }}
        >
          New Habit
        </Button>
      </Card>

      {errorMessage && (
        <div className="flex items-center justify-between rounded-2xl border border-danger/35 bg-danger/10 px-4 py-3 text-xs text-danger">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4" />
            {errorMessage}
          </span>
          <Button size="sm" variant="outline" onClick={loadHabits}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <TasksSkeleton />
      ) : viewTab === 'insights' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card padding="lg" className="space-y-4">
            <CardHeader className="mb-0">
              <div>
                <CardEyebrow>7-Day Momentum</CardEyebrow>
                <CardTitle className="mt-1">Daily Completion Rate</CardTitle>
                <CardDescription>Completed habits vs total active habits per day</CardDescription>
              </div>
            </CardHeader>

            {!stats?.weekly_chart_data?.length ? (
              <p className="py-6 text-sm text-muted">No weekly habit data available yet.</p>
            ) : (
              <div className="grid h-44 grid-cols-7 items-end gap-2 pt-3">
                {stats.weekly_chart_data.map((bar, idx) => {
                  const pct = Math.round(Number(bar.completion_rate ?? 0) * 100);
                  return (
                    <div
                      key={`${bar.day}-${idx}`}
                      className="flex h-full flex-col items-center justify-end gap-2"
                      title={`${bar.day}: ${bar.completed_count ?? 0}/${bar.total_count ?? 0} (${pct}%)`}
                    >
                      <span className="font-mono text-[11px] font-semibold text-muted">{pct}%</span>
                      <div className="flex h-28 w-full max-w-[34px] items-end rounded-xl border border-border bg-surface-variant/60 p-1">
                        <div
                          className="w-full rounded-lg bg-primary transition-all duration-500"
                          style={{ height: `${pct > 0 ? Math.max(pct, 8) : 0}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-muted">{bar.day}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card padding="lg" className="space-y-4">
            <CardHeader className="mb-0">
              <div>
                <CardEyebrow>4-Week Overview</CardEyebrow>
                <CardTitle className="mt-1">Monthly Habit Consistency</CardTitle>
                <CardDescription>Weekly habit check-ins across the last 28 days</CardDescription>
              </div>
            </CardHeader>

            {!stats?.monthly_chart_data?.length ? (
              <p className="py-6 text-sm text-muted">No monthly habit data available yet.</p>
            ) : (
              <div className="space-y-3">
                {stats.monthly_chart_data.map((wk, idx) => {
                  const pct = Math.round(Number(wk.completion_rate ?? 0) * 100);
                  return (
                    <div key={`${wk.week_label}-${idx}`} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-text">{wk.week_label}</span>
                        <span className="font-mono text-muted ff-tabular">
                          {wk.completed_count ?? 0}/{wk.total_expected ?? 0} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-variant">
                        <div
                          className="h-full rounded-full bg-success transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      ) : habits.length === 0 ? (
        <EmptyState
          icon={<Repeat className="h-5 w-5" />}
          title="No habits created yet"
          description="Build daily or weekly habits to compound focus consistency alongside your deep work blocks."
          actionLabel="Create Habit"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {habits.map((habit) => (
            <Card
              key={habit.id}
              padding="md"
              className={cn(
                'flex flex-col justify-between gap-4 transition-colors',
                habit.is_completed_today && 'border-primary/60 bg-primary-subtle/40',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-text">{habit.title}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {habit.frequency} • {habit.total_completions} total check-ins
                  </p>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeleteTarget(habit)}
                  aria-label="Delete habit"
                  className="text-muted hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                <div className="flex items-center gap-3 text-xs font-semibold text-muted ff-tabular">
                  <span className="inline-flex items-center gap-1 text-warning">
                    <Flame className="h-3.5 w-3.5" />
                    {habit.streak_count}d
                  </span>
                  <span>Best {habit.longest_streak}d</span>
                </div>

                <Button
                  size="sm"
                  variant={habit.is_completed_today ? 'primary' : 'outline'}
                  leftIcon={<Check className="h-3.5 w-3.5" />}
                  onClick={() => handleToggleHabit(habit)}
                >
                  {habit.is_completed_today ? 'Done Today' : 'Check In'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Habit Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        eyebrow="New Routine"
        title="Create Daily Habit"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)} disabled={isCreating}>
              Cancel
            </Button>
            <Button variant="primary" isLoading={isCreating} onClick={handleCreateHabit}>
              Create Habit
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && (
            <p className="rounded-xl border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-danger">
              {formError}
            </p>
          )}
          <Input
            label="Habit Title"
            placeholder="e.g. Morning Deep Work Sprint"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Select
            label="Icon"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            options={HABIT_ICONS}
          />
          <Select
            label="Frequency"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value)}
            options={[
              { value: 'Daily', label: 'Daily' },
              { value: 'Weekdays', label: 'Weekdays' },
              { value: 'Weekly', label: 'Weekly' },
            ]}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteHabit}
        isLoading={isDeleting}
        title="Delete habit?"
        description={`Delete "${deleteTarget?.title}" and its habit check-in history?`}
        confirmLabel="Delete Habit"
      />
    </div>
  );
}
