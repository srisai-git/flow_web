import { Award, CheckCircle2, Flame, ShieldCheck, TrendingUp } from 'lucide-react';
import { Button } from '../ui/Button';

export interface MeditoFocusStatsProps {
  consistencyScore: number;
  currentStreak: number;
  longestStreak: number;
  totalSessions: number;
  activeFocusDays?: number;
  onDetailsClick?: () => void;
}

export function MeditoFocusStats({
  consistencyScore,
  currentStreak,
  longestStreak,
  totalSessions,
  activeFocusDays,
  onDetailsClick,
}: MeditoFocusStatsProps) {
  const safeConsistency = Math.max(0, Math.min(100, Math.round(consistencyScore)));

  const tiles = [
    {
      label: 'Consistency Score',
      value: `${safeConsistency}%`,
      subtext:
        activeFocusDays !== undefined
          ? `${activeFocusDays} active focus days`
          : 'Focus-only regularity',
      icon: TrendingUp,
      valueClass: 'text-[#10B981]',
      badgeClass: 'border-[#10B981]/35 bg-[#10B981]/15 text-[#10B981]',
    },
    {
      label: 'Current Streak',
      value: `${currentStreak}d`,
      subtext: currentStreak > 0 ? 'Focus-only active run' : 'Complete a session today',
      icon: Flame,
      valueClass: 'text-[#C4B5FD]',
      badgeClass: 'border-[#8B5CF6]/40 bg-[#7C3AED]/20 text-[#C4B5FD]',
    },
    {
      label: 'Longest Streak',
      value: `${longestStreak}d`,
      subtext: 'All-time personal best',
      icon: Award,
      valueClass: 'text-white',
      badgeClass: 'border-[#8B5CF6]/30 bg-[#12101E] text-[#A78BFA]',
    },
    {
      label: 'Total Sessions',
      value: `${totalSessions}`,
      subtext: 'Clean completed sprints',
      icon: CheckCircle2,
      valueClass: 'text-[#10B981]',
      badgeClass: 'border-[#10B981]/30 bg-[#10B981]/12 text-[#10B981]',
    },
  ];

  return (
    <div className="rounded-2xl border border-[#8B5CF6]/35 bg-[#070510] p-5 text-white shadow-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#10B981]/35 bg-[#10B981]/12 text-[#10B981]">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] text-[#A78BFA] uppercase">
              Focus-Only Consistency
            </p>
            <h3 className="text-base font-extrabold text-white">Focus Stats</h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/40 bg-[#10B981]/15 px-3 py-1 text-xs font-bold text-[#10B981] ff-tabular">
            {safeConsistency}% Consistency
          </span>
          {onDetailsClick && (
            <Button
              size="sm"
              variant="outline"
              className="border-[#8B5CF6]/35 bg-[#12101E] text-[#C4B5FD] hover:bg-[#1B1730]"
              onClick={onDetailsClick}
            >
              Details
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <div
              key={tile.label}
              className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#8B5CF6]/20 bg-[#100D1D] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">{tile.label}</span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border ${tile.badgeClass}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div>
                <p className={`text-2xl font-extrabold tracking-tight ff-tabular ${tile.valueClass}`}>
                  {tile.value}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">{tile.subtext}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
          <span>Daily Consistency Meter</span>
          <span className="font-mono font-bold text-[#10B981] ff-tabular">{safeConsistency}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#161326]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#10B981] transition-all duration-500"
            style={{ width: `${safeConsistency}%` }}
          />
        </div>
      </div>
    </div>
  );
}
