import { Calendar, CheckCircle2, Flame, Hourglass, Share2, TreePine } from 'lucide-react';
import { Button, Modal } from '@/components';
import { useToast } from '@/hooks';

interface StreakModalProps {
  open: boolean;
  onClose: () => void;
  consistencyScore?: number;
  treesGrown?: number;
  treesWithered?: number;
  currentStreak: number;
  longestStreak: number;
  totalSessions: number;
  totalFocusMinutes: number;
}

export function StreakModal({
  open,
  onClose,
  treesGrown,
  treesWithered = 0,
  currentStreak,
  longestStreak,
  totalSessions,
  totalFocusMinutes,
}: StreakModalProps) {
  const { showToast } = useToast();
  const safeTreesGrown = treesGrown ?? totalSessions;

  const totalHours = Math.floor(totalFocusMinutes / 60);
  const totalMins = totalFocusMinutes % 60;

  const handleShare = async () => {
    const shareText = `I've grown ${safeTreesGrown} healthy trees with a ${currentStreak}-day deep focus streak (${totalSessions} sessions) on FocusFlow!`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'FocusFlow Flow Garden', text: shareText });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        showToast({
          variant: 'success',
          title: 'Stats copied',
          description: 'Your FocusFlow garden & streak summary is copied to clipboard.',
        });
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const rows = [
    {
      icon: TreePine,
      accent: 'border border-[#10B981]/35 bg-[#10B981]/15 text-[#10B981]',
      title: `${safeTreesGrown} Healthy (${treesWithered} Withered)`,
      subtitle: 'Trees Grown in Flow Garden',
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
      subtitle: 'Total deep work time',
    },
  ];

  return (
    <Modal open={open} onClose={onClose} title="Flow Garden & Streak Summary" size="sm">
      <div className="space-y-3">
        {rows.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.subtitle}
              className="flex items-center gap-3 rounded-xl border border-[#8B5CF6]/20 bg-[#12101E] p-3"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.accent}`}>
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-white ff-tabular">{item.title}</p>
                <p className="text-xs text-slate-400">{item.subtitle}</p>
              </div>
            </div>
          );
        })}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={handleShare} leftIcon={<Share2 className="h-3.5 w-3.5" />}>
            Share
          </Button>
          <Button size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
