import { useState } from 'react';
import { ArrowRight, Check, Clock, LogOut, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, Input } from '@/components';
import { useAuth, useToast } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import { getErrorMessage, profileService } from '@/services';
import { cn } from '@/utils';

const FOCUS_AREAS = [
  'Coding & Projects',
  'Study & Academics',
  'Creative Work',
  'Deep Work',
  'Others',
] as const;

const DAILY_GOALS = [
  { id: '2h', title: '2 Hours / Day', subtitle: 'Light & consistent daily habit', minutes: 120, interval: 25 },
  { id: '3.5h', title: '3.5 Hours / Day', subtitle: 'Balanced deep work rhythm', minutes: 210, interval: 45 },
  { id: '5h', title: '5 Hours / Day', subtitle: 'High-output maker schedule', minutes: 300, interval: 50 },
  { id: '6h', title: '6+ Hours / Day', subtitle: 'Intensive sprint commitment', minutes: 360, interval: 60 },
] as const;

const SESSION_INTERVALS = [25, 45, 60, 90] as const;

export function OnboardingPage() {
  const navigate = useNavigate();
  const { user, completeOnboarding, logoutSession } = useAuth();
  const { showToast } = useToast();

  const [selectedArea, setSelectedArea] = useState<string>('Coding & Projects');
  const [customArea, setCustomArea] = useState('');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(210);
  const [intervalMinutes, setIntervalMinutes] = useState<number>(45);
  const [isSaving, setIsSaving] = useState(false);

  const effectiveArea =
    selectedArea === 'Others' ? customArea.trim() || 'Deep Work' : selectedArea;

  const handleSaveAndContinue = async () => {
    if (!user?.id) {
      completeOnboarding();
      navigate(ROUTES.DASHBOARD, { replace: true });
      return;
    }

    setIsSaving(true);
    try {
      const response = await profileService.savePreferences({
        user_id: user.id,
        primary_goal: effectiveArea,
        daily_focus_goal_minutes: dailyGoalMinutes,
        preferred_focus_duration: intervalMinutes,
        reminders_enabled: 1,
        reminder_time: '09:00 AM',
      });

      completeOnboarding(response.preferences ?? response.data ?? null);
      showToast({
        variant: 'success',
        title: 'Workspace personalized',
        description: `Daily focus goal set to ${Math.round(dailyGoalMinutes / 60)}h with ${intervalMinutes}m sprints.`,
      });
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Could not save preferences',
        description: getErrorMessage(err),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = () => {
    logoutSession();
    showToast({
      variant: 'info',
      title: 'Signed out',
      description: 'You can sign back in or register another account.',
    });
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-primary-light uppercase">
          <Target className="h-3.5 w-3.5" />
          <span>Primary Focus Area</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {FOCUS_AREAS.map((area) => {
            const active = selectedArea === area;
            return (
              <button
                key={area}
                type="button"
                onClick={() => setSelectedArea(area)}
                className={cn(
                  'cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all',
                  active
                    ? 'border-primary bg-primary-subtle text-primary-light'
                    : 'border-border bg-surface-variant/60 text-text-secondary hover:border-border-strong hover:text-text',
                )}
              >
                {area}
              </button>
            );
          })}
        </div>

        {selectedArea === 'Others' && (
          <Input
            placeholder="Describe your focus area (e.g. Exam Prep, Writing)"
            value={customArea}
            onChange={(e) => setCustomArea(e.target.value)}
          />
        )}
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-primary-light uppercase">
          <Clock className="h-3.5 w-3.5" />
          <span>Daily Focus Target</span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {DAILY_GOALS.map((goal) => {
            const active = dailyGoalMinutes === goal.minutes;
            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => {
                  setDailyGoalMinutes(goal.minutes);
                  setIntervalMinutes(goal.interval);
                }}
                className={cn(
                  'flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition-all',
                  active
                    ? 'border-primary bg-primary-subtle'
                    : 'border-border bg-surface-variant/50 hover:border-border-strong',
                )}
              >
                <div>
                  <p className="text-sm font-bold text-text">{goal.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{goal.subtitle}</p>
                </div>
                {active && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5">
        <p className="text-xs font-bold tracking-wider text-muted uppercase">
          Preferred Sprint Duration
        </p>
        <div className="grid grid-cols-4 gap-2">
          {SESSION_INTERVALS.map((mins) => {
            const active = intervalMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                onClick={() => setIntervalMinutes(mins)}
                className={cn(
                  'cursor-pointer rounded-xl border py-2.5 text-xs font-bold transition-all ff-tabular',
                  active
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-surface-variant/60 text-text-secondary hover:text-text',
                )}
              >
                {mins} min
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-danger"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="ghost"
            onClick={() => {
              completeOnboarding();
              navigate(ROUTES.DASHBOARD, { replace: true });
            }}
            disabled={isSaving}
          >
            Skip for now
          </Button>
          <Button
            variant="primary"
            size="lg"
            isLoading={isSaving}
            onClick={handleSaveAndContinue}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            {isSaving ? 'Saving setup...' : 'Enter Workspace'}
          </Button>
        </div>
      </div>
    </div>
  );
}
