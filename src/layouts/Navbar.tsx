import { useEffect, useState } from 'react';
import { Bell, Flame, Menu, Moon, Sun, Timer } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, GrootAvatar } from '@/components';
import { useAppStore, useAuth, useTimer } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import { habitService } from '@/services';
import { SignOutButton } from './SignOutButton';

const routeTitles: Array<{ prefix: string; eyebrow: string; title: string }> = [
  { prefix: ROUTES.DASHBOARD, eyebrow: 'Workspace Overview', title: 'Dashboard' },
  { prefix: ROUTES.TIMER, eyebrow: 'Deep Work Engine', title: 'Focus Timer' },
  { prefix: ROUTES.ACTIVITIES, eyebrow: 'Execution & Consistency', title: 'Tasks & Habits' },
  { prefix: ROUTES.INSIGHTS, eyebrow: 'Performance Analytics', title: 'Productivity Insights' },
  { prefix: ROUTES.GROOT_AI, eyebrow: 'AI Companion', title: 'Groot AI' },
  { prefix: ROUTES.EDIT_PROFILE, eyebrow: 'Personal Details', title: 'Edit Profile' },
  { prefix: ROUTES.PROFILE, eyebrow: 'Workspace Preferences', title: 'Profile & Settings' },
  { prefix: ROUTES.NOTIFICATIONS, eyebrow: 'Alerts & Schedule', title: 'Notifications & Reminders' },
  { prefix: ROUTES.DATA_AI, eyebrow: 'Privacy & Assistant', title: 'Data & AI Preferences' },
  { prefix: ROUTES.EXPORT, eyebrow: 'Data Management', title: 'Export Productivity Data' },
  { prefix: ROUTES.ABOUT, eyebrow: 'Architecture', title: 'About FocusFlow' },
  { prefix: ROUTES.DESIGN_SYSTEM, eyebrow: 'UI Foundation', title: 'Design System & Layout' },
];

function resolvePageMeta(pathname: string) {
  const match = routeTitles.find((item) => pathname.startsWith(item.prefix));
  return match ?? { eyebrow: 'FocusFlow Web', title: 'Dashboard' };
}

export function Navbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { themeMode, setThemeMode } = useAppStore();
  const { user } = useAuth();
  const { isRunning: timerRunning, remainingSeconds: timerSeconds } = useTimer();
  const userId = user?.id ?? 0;
  const [streakDays, setStreakDays] = useState<number | null>(null);
  const meta = resolvePageMeta(pathname);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    const fetchStreak = () => {
      habitService
        .getStreak(userId)
        .then((res) => {
          if (active && res.data) {
            setStreakDays(Number(res.data.current_streak ?? 0));
          }
        })
        .catch(() => {
          // Keep previous streak state on transient network failure
        });
    };

    fetchStreak();
    window.addEventListener('ff:workspace-updated', fetchStreak);
    return () => {
      active = false;
      window.removeEventListener('ff:workspace-updated', fetchStreak);
    };
  }, [userId]);

  const toggleTheme = () => {
    setThemeMode(themeMode === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={onOpenMenu}
          className="lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold tracking-[0.14em] text-primary-light uppercase">
            {meta.eyebrow}
          </p>
          <h1 className="truncate text-base font-bold text-text sm:text-lg">{meta.title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        {timerRunning && (
          <button
            type="button"
            onClick={() => navigate(ROUTES.TIMER)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-primary/40 bg-primary-subtle px-2.5 py-1.5 font-mono text-xs font-bold text-primary-light transition-colors hover:bg-primary/20 ff-tabular"
            title="Active Focus Timer running — click to view"
          >
            <Timer className="h-3.5 w-3.5 animate-pulse" />
            <span>
              {String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:
              {String(timerSeconds % 60).padStart(2, '0')}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate(ROUTES.INSIGHTS)}
          className="hidden cursor-pointer items-center gap-1.5 rounded-xl border border-warning/35 bg-warning/12 px-2.5 py-1.5 text-xs font-bold text-warning transition-colors hover:bg-warning/20 sm:inline-flex"
          title="Active productivity streak"
        >
          <Flame className="h-3.5 w-3.5" />
          <span className="ff-tabular">{streakDays !== null ? `${streakDays}d` : '—'}</span>
        </button>

        <Button
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          aria-label={themeMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={themeMode === 'dark' ? 'Clean Light Theme' : 'Obsidian Dark Theme'}
        >
          {themeMode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate(ROUTES.NOTIFICATIONS)}
          aria-label="Notifications & Reminders"
          title="Notifications & Reminders"
        >
          <Bell className="h-4 w-4" />
        </Button>

        <button
          type="button"
          onClick={() => navigate(ROUTES.GROOT_AI)}
          className="cursor-pointer rounded-full transition-transform duration-150 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          aria-label="Open Groot AI"
          title="Ask Groot AI"
        >
          <GrootAvatar size={36} />
        </button>

        <SignOutButton iconOnly className="hidden sm:inline-flex" />
      </div>
    </header>
  );
}
