import { Clock } from 'lucide-react';
import { Card, CardDescription, CardEyebrow, CardHeader, CardTitle, EmptyState } from '@/components';
import type { InsightsDailyBar } from '@/types';
import { cn } from '@/utils';

interface FocusTrendChartProps {
  data: InsightsDailyBar[];
  weekFocusMinutes: number;
  dailyGoalMinutes: number;
  bestWindow?: string;
  onStartFocus: () => void;
}

export function FocusTrendChart({
  data,
  weekFocusMinutes,
  dailyGoalMinutes,
  bestWindow,
  onStartFocus,
}: FocusTrendChartProps) {
  const maxMinutes = Math.max(
    dailyGoalMinutes > 0 ? dailyGoalMinutes : 60,
    ...data.map((d) => Number(d.focus_minutes || 0)),
    30,
  );
  const hasAnyMinutes = data.some((d) => Number(d.focus_minutes || 0) > 0);
  const weekHours = (weekFocusMinutes / 60).toFixed(1);

  return (
    <Card padding="lg" className="flex h-full flex-col justify-between gap-5">
      <CardHeader className="mb-0">
        <div>
          <CardEyebrow>7-Day Focus Activity</CardEyebrow>
          <CardTitle className="mt-1">Weekly Focus Minutes</CardTitle>
          <CardDescription>
            {weekFocusMinutes}m ({weekHours}h) completed over the last 7 days
            {bestWindow ? ` • Best window: ${bestWindow}` : ''}
          </CardDescription>
        </div>
        <span className="rounded-xl border border-border bg-surface-variant px-2.5 py-1 font-mono text-xs font-semibold text-primary-light">
          Goal {Math.round(dailyGoalMinutes)}m/d
        </span>
      </CardHeader>

      {data.length === 0 || !hasAnyMinutes ? (
        <EmptyState
          icon={<Clock className="h-5 w-5" />}
          title="No focus minutes logged this week"
          description="Complete a Pomodoro or deep work sprint to populate your 7-day trend chart."
          actionLabel="Start Focus Session"
          onAction={onStartFocus}
        />
      ) : (
        <div className="space-y-3">
          <div className="grid h-44 grid-cols-7 items-end gap-2 sm:gap-3 pt-4">
            {data.map((bar, index) => {
              const mins = Number(bar.focus_minutes || 0);
              const pct = Math.min(100, Math.round((mins / maxMinutes) * 100));
              const hitGoal = dailyGoalMinutes > 0 && mins >= dailyGoalMinutes;
              const isToday = index === data.length - 1;

              return (
                <div
                  key={bar.date || `${bar.day}-${index}`}
                  className="group flex h-full flex-col items-center justify-end gap-2"
                  title={`${bar.day} (${bar.date}): ${mins} min`}
                >
                  <span className="font-mono text-[11px] font-semibold text-muted transition-colors group-hover:text-text">
                    {mins > 0 ? `${mins}m` : '0'}
                  </span>

                  <div className="relative flex h-28 w-full max-w-[38px] items-end overflow-hidden rounded-xl border border-border/70 bg-surface-variant/70 p-1">
                    <div
                      className={cn(
                        'w-full rounded-lg transition-all duration-500',
                        hitGoal
                          ? 'bg-success'
                          : isToday
                            ? 'bg-primary'
                            : 'bg-primary/65 group-hover:bg-primary-light',
                      )}
                      style={{ height: `${mins > 0 ? Math.max(pct, 8) : 0}%` }}
                    />
                  </div>

                  <span
                    className={cn(
                      'text-[11px] font-semibold',
                      isToday ? 'text-primary-light' : 'text-muted',
                    )}
                  >
                    {bar.day}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted">
            <span>Bars show completed focus minutes per day</span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary" /> Focus logged
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-success" /> Goal met
              </span>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
