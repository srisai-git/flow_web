import { Calendar, CheckCircle2, Flame, Hourglass, Share2, TrendingUp } from 'lucide-react';
import { Button, Modal } from '@/components';
import { useToast } from '@/hooks';

interface StreakModalProps {
  open: boolean;
  onClose: () => void;
  consistencyScore: number;
  currentStreak: number;
  longestStreak: number;
  totalSessions: number;
  totalFocusMinutes: number;
}

export function StreakModal({
  open,
  onClose,
  consistencyScore,
  currentStreak,
  longestStreak,
  totalSessions,
  totalFocusMinutes,
}: StreakModalProps) {
  const { showToast } = useToast();

  const totalHours = Math.floor(totalFocusMinutes / 60);
  const totalMins = totalFocusMinutes % 60;

  const handleShare = async () => {
    const shareText = `I'm at ${consistencyScore}% focus consistency with a ${currentStreak}-day deep focus streak (${totalSessions} sessions) on FocusFlow!`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'FocusFlow Consistency', text: shareText });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        showToast({
          variant: 'success',
          title: 'Stats copied',
          description: 'Your FocusFlow streak and consistency summary is copied to clipboard.',
        });
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const rows = [
    {
      icon: TrendingUp,
      accent: 'border border-[#10B981]/35 bg-[#10B981]/15 text-[#10B981]',
      title: `${consistencyScore}%`,
      subtitle: 'Consistency Score (Focus-only)',
    },
    {
      icon: Flame,
      accent: 'border border-[#8B5CF6]/40 bg-[#7C3AED]/20 text-[#C4B5FD]',
      title: `${currentStreak} days`,
      subtitle: 'Current active focus streak',
    },
    {
      icon: Calendar,
      accent: 'border border-[#8B5CF6]/30 bg-[#12101E] text-[#A78BFA]',
      title: `${longestStreak} days`,
      subtitle: 'Longest recorded focus streak',
    },
    {
      icon: CheckCircle2,
      accent: 'border border-[#10B981]/30 bg-[#10B981]/12 text-[#10B981]',
      title: `${totalSessions}`,
      subtitle: 'Total clean focus sessions',
    },
    {
      icon: Hourglass,
      accent: 'border border-[#8B5CF6]/30 bg-[#12101E] text-[#C4B5FD]',
      title: `${totalHours} hrs ${totalMins} min`,
      subtitle: 'Lifetime deep focus time',
    },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="Focus Consistency"
      title="Focus Stats"
      description="Computed strictly from clean completed focus sessions using your local calendar date."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" leftIcon={<Share2 className="h-4 w-4" />} onClick={handleShare}>
            Share Stats
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {rows.map(({ icon: Icon, accent, title, subtitle }) => (
          <div
            key={subtitle}
            className="flex items-center gap-3.5 rounded-xl border border-[#8B5CF6]/25 bg-[#070510] px-4 py-3 text-white"
          >
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${accent}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold text-white ff-tabular">{title}</p>
              <p className="text-xs text-slate-400">{subtitle}</p>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
