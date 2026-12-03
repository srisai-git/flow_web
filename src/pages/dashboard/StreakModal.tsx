import { Calendar, CheckCircle2, Flame, Hourglass, Share2 } from 'lucide-react';
import { Button, Modal } from '@/components';
import { useToast } from '@/hooks';

interface StreakModalProps {
  open: boolean;
  onClose: () => void;
  currentStreak: number;
  longestStreak: number;
  habitsCompleted: number;
  totalFocusMinutes: number;
}

export function StreakModal({
  open,
  onClose,
  currentStreak,
  longestStreak,
  habitsCompleted,
  totalFocusMinutes,
}: StreakModalProps) {
  const { showToast } = useToast();

  const totalHours = Math.floor(totalFocusMinutes / 60);
  const totalMins = totalFocusMinutes % 60;

  const handleShare = async () => {
    const shareText = `I'm on a ${currentStreak}-day deep focus streak with FocusFlow! Logged ${totalHours}h ${totalMins}m of productive flow.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'FocusFlow Streak', text: shareText });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        showToast({
          variant: 'success',
          title: 'Streak copied',
          description: 'Your FocusFlow streak summary is copied to clipboard.',
        });
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const rows = [
    {
      icon: Flame,
      accent: 'bg-warning/15 text-warning',
      title: `${currentStreak} days`,
      subtitle: 'Current active streak',
    },
    {
      icon: Calendar,
      accent: 'bg-primary-subtle text-primary-light',
      title: `${longestStreak} days`,
      subtitle: 'Longest recorded streak',
    },
    {
      icon: CheckCircle2,
      accent: 'bg-success/15 text-success',
      title: `${habitsCompleted}`,
      subtitle: 'Total habit completions',
    },
    {
      icon: Hourglass,
      accent: 'bg-cyan/15 text-cyan',
      title: `${totalHours} hrs ${totalMins} min`,
      subtitle: 'Lifetime deep focus time',
    },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="Consistency Milestone"
      title="Streak & Focus Totals"
      description="Live activity summary computed across your focus sessions, completed tasks, and habits."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" leftIcon={<Share2 className="h-4 w-4" />} onClick={handleShare}>
            Share Streak
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {rows.map(({ icon: Icon, accent, title, subtitle }) => (
          <div
            key={subtitle}
            className="flex items-center gap-3.5 rounded-xl border border-border bg-surface-variant/60 px-4 py-3"
          >
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${accent}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold text-text ff-tabular">{title}</p>
              <p className="text-xs text-muted">{subtitle}</p>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
