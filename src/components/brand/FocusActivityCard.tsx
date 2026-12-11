import { useMemo, useState } from 'react';
import { BookOpen, ClipboardList, Code2, GraduationCap, Hourglass } from 'lucide-react';
import type { FocusSessionRecord } from '@/types';
import { getLocalClientDate } from '@/utils';

const BAR_COLORS = ['#8B5CF6', '#10B981', '#38BDF8', '#F59E0B', '#EC4899'];

function resolveActivityIcon(activity: string) {
  const lower = activity.toLowerCase();
  if (lower.includes('coding') || lower.includes('project') || lower.includes('dev')) {
    return Code2;
  }
  if (lower.includes('read') || lower.includes('book')) {
    return BookOpen;
  }
  if (lower.includes('study') || lower.includes('exam')) {
    return GraduationCap;
  }
  if (lower.includes('assign') || lower.includes('homework')) {
    return ClipboardList;
  }
  return Hourglass;
}

function parseSessionDate(raw?: string | null): Date | null {
  if (!raw) return null;
  const dt = new Date(raw.replace(' ', 'T'));
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function formatAuditTimestamp(raw?: string | null): string {
  const dt = parseSessionDate(raw);
  if (!dt) return raw || 'Just now';
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function FocusActivityCard({ sessions }: { sessions: FocusSessionRecord[] }) {
  const [expanded, setExpanded] = useState(false);
  const [todayDateKey] = useState(() => getLocalClientDate());

  const focusSessions = useMemo(
    () => sessions.filter((s) => !s.session_type?.toLowerCase().includes('break')),
    [sessions],
  );

  const sevenDayBars = useMemo(() => {
    const minutesByDay = new Map<string, number>();
    for (const s of focusSessions) {
      if (s.status !== 'completed') continue;
      const dt = parseSessionDate(s.completed_at || s.started_at || s.created_at);
      if (!dt) continue;
      const key = getLocalClientDate(dt);
      minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + Math.max(0, Number(s.duration_minutes || 0)));
    }

    const [y, m, dayNum] = todayDateKey.split('-').map(Number);
    const today = new Date(y, (m || 1) - 1, dayNum || 1);
    const bars: Array<{ key: string; dayLabel: string; minutes: number; isToday: boolean }> = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = getLocalClientDate(d);
      bars.push({
        key,
        dayLabel: d.toLocaleDateString(undefined, { weekday: 'short' }),
        minutes: minutesByDay.get(key) ?? 0,
        isToday: key === todayDateKey,
      });
    }
    return bars;
  }, [focusSessions, todayDateKey]);

  const maxDayMinutes = useMemo(
    () => Math.max(1, ...sevenDayBars.map((b) => b.minutes)),
    [sevenDayBars],
  );

  const totalWeekMinutes = useMemo(
    () => sevenDayBars.reduce((sum, b) => sum + b.minutes, 0),
    [sevenDayBars],
  );

  const breakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of focusSessions) {
      if (s.status !== 'completed') continue;
      const key = (s.activity_type || s.tag || 'Study / Exam Prep').trim() || 'Study / Exam Prep';
      map.set(key, (map.get(key) ?? 0) + Math.max(0, Number(s.duration_minutes || 0)));
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [focusSessions]);

  const totalCompletedMinutes = useMemo(
    () => Math.max(1, breakdown.reduce((sum, [, mins]) => sum + mins, 0)),
    [breakdown],
  );

  const visibleFeed = useMemo(
    () => (expanded ? focusSessions.slice(0, 20) : focusSessions.slice(0, 5)),
    [expanded, focusSessions],
  );

  return (
    <div className="rounded-2xl border border-[#8B5CF6]/35 bg-[#070510] p-5 text-white shadow-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-[0.12em] text-[#A78BFA] uppercase">
            Category &amp; Daily Audit
          </p>
          <h3 className="text-base font-extrabold text-white">Focus Activity</h3>
        </div>
        {focusSessions.length > 5 && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="cursor-pointer text-xs font-bold text-[#C4B5FD] transition-colors hover:text-white"
          >
            {expanded ? 'Show Less' : `View All (${focusSessions.length})`}
          </button>
        )}
      </div>

      {/* 7-Day Daily Focus Tracking Bar */}
      <div className="mb-5 rounded-xl border border-[#8B5CF6]/20 bg-[#100D1D] p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-xs font-bold tracking-wide text-slate-300 uppercase">
            7-Day Daily Focus
          </p>
          <span className="font-mono text-xs font-bold text-[#10B981] ff-tabular">
            {totalWeekMinutes}m this week
          </span>
        </div>

        <div className="grid grid-cols-7 items-end gap-2">
          {sevenDayBars.map((bar) => {
            const pct =
              bar.minutes > 0 ? Math.max(14, Math.round((bar.minutes / maxDayMinutes) * 100)) : 6;
            const barColor =
              bar.minutes === 0 ? '#241F3B' : bar.isToday ? '#10B981' : '#8B5CF6';

            return (
              <div key={bar.key} className="flex flex-col items-center gap-1.5">
                <span
                  className={
                    bar.isToday && bar.minutes > 0
                      ? 'font-mono text-[10px] font-bold text-[#10B981] ff-tabular'
                      : 'font-mono text-[10px] font-semibold text-slate-400 ff-tabular'
                  }
                >
                  {bar.minutes > 0 ? `${bar.minutes}m` : '—'}
                </span>
                <div className="flex h-16 w-full max-w-[26px] items-end overflow-hidden rounded-md bg-[#070510] p-0.5">
                  <div
                    className="w-full rounded-sm transition-all duration-500"
                    style={{ height: `${pct}%`, backgroundColor: barColor }}
                  />
                </div>
                <span
                  className={
                    bar.isToday
                      ? 'text-[10px] font-bold text-white'
                      : 'text-[10px] font-medium text-slate-400'
                  }
                >
                  {bar.dayLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {focusSessions.length === 0 ? (
        <div className="rounded-xl border border-[#8B5CF6]/20 bg-[#100D1D] p-4 text-xs text-slate-400">
          Select an activity tag on the Focus Timer and complete a sprint to populate your time
          breakdown and recent session audit log.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Time by Activity */}
          <div className="space-y-3 lg:col-span-5">
            <p className="text-xs font-bold tracking-wide text-slate-300 uppercase">
              Time by Activity
            </p>
            {breakdown.length === 0 ? (
              <p className="rounded-xl border border-[#8B5CF6]/20 bg-[#100D1D] p-3.5 text-xs text-slate-400">
                Complete a clean focus session to record activity minutes.
              </p>
            ) : (
              <div className="space-y-3 rounded-xl border border-[#8B5CF6]/20 bg-[#100D1D] p-4">
                {breakdown.map(([category, mins], index) => {
                  const color = BAR_COLORS[index % BAR_COLORS.length];
                  const pct = Math.max(6, Math.min(100, Math.round((mins / totalCompletedMinutes) * 100)));
                  return (
                    <div key={category} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-2 truncate font-semibold text-slate-100">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: color }}
                          />
                          <span className="truncate">{category}</span>
                        </span>
                        <span className="shrink-0 font-mono font-bold text-slate-200 ff-tabular">
                          {mins}m
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#19152B]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Session Log */}
          <div className="space-y-3 lg:col-span-7">
            <p className="text-xs font-bold tracking-wide text-slate-300 uppercase">
              Recent Activity Log
            </p>
            <div className="space-y-2.5">
              {visibleFeed.map((session) => {
                const activityLabel =
                  session.activity_type || session.tag || session.task_title || 'Study / Exam Prep';
                const platformLabel =
                  session.platform_source && session.platform_source.toLowerCase().includes('web')
                    ? 'Web'
                    : 'Android';
                const isCompleted = session.status === 'completed';
                const reasonText = session.status_reason?.trim();
                const statusBadgeLabel = isCompleted
                  ? 'Completed'
                  : reasonText
                    ? `Interrupted • ${reasonText}`
                    : 'Interrupted';
                const Icon = resolveActivityIcon(activityLabel);
                const timestamp = formatAuditTimestamp(
                  session.completed_at || session.started_at || session.created_at,
                );

                return (
                  <div
                    key={session.id || `${session.started_at}-${activityLabel}`}
                    className="flex flex-col gap-2 rounded-xl border border-[#8B5CF6]/20 bg-[#100D1D] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#8B5CF6]/35 bg-[#7C3AED]/20 text-[#C4B5FD]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold text-white">{activityLabel}</p>
                          <span className="rounded-md border border-[#8B5CF6]/30 bg-[#18132B] px-1.5 py-0.5 text-[10px] font-bold text-[#C4B5FD]">
                            {platformLabel}
                          </span>
                        </div>
                        <p className="truncate text-xs text-slate-400">
                          {session.duration_minutes} mins • {timestamp}
                        </p>
                      </div>
                    </div>

                    <span
                      className={
                        isCompleted
                          ? 'self-start shrink-0 rounded-full border border-[#10B981]/40 bg-[#10B981]/15 px-2.5 py-1 text-[11px] font-bold text-[#10B981] sm:self-center'
                          : 'self-start shrink-0 rounded-full border border-[#EF4444]/40 bg-[#EF4444]/15 px-2.5 py-1 text-[11px] font-bold text-[#F87171] sm:self-center'
                      }
                    >
                      {statusBadgeLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
