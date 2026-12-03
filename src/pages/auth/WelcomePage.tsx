import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, LogIn, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button } from '@/components';
import { ROUTES } from '@/routes/paths';
import { dashboardService } from '@/services';

export function WelcomePage() {
  const [serverHealthy, setServerHealthy] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    dashboardService
      .getHealth()
      .then((res) => {
        if (active) setServerHealthy(res.status === 'healthy');
      })
      .catch(() => {
        if (active) setServerHealthy(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant="primary">
          Synced with FocusFlow Android
        </Badge>
        {serverHealthy !== null && (
          <Badge variant={serverHealthy ? 'success' : 'warning'}>
            <span
              className={`h-1.5 w-1.5 rounded-full ${serverHealthy ? 'bg-success' : 'bg-warning'}`}
              aria-hidden="true"
            />
            {serverHealthy ? 'Backend Connected' : 'Backend Offline'}
          </Badge>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-bold tracking-tight text-text">
          Let&apos;s get started
        </h2>
        <p className="text-sm leading-relaxed text-muted">
          A refined sanctuary for deep work, habit consistency, and personal clarity. Use your
          existing FocusFlow Android account or create a new one below.
        </p>
      </div>

      <div className="space-y-2.5 rounded-xl border border-border bg-surface-variant/60 p-4">
        {[
          {
            icon: CheckCircle2,
            text: 'Access the same tasks, habits, streaks, and sessions as your phone',
          },
          {
            icon: ShieldCheck,
            text: 'Strict focus intervals with distraction logging & accountability',
          },
          {
            icon: Sparkles,
            text: 'Groot AI companion ready to break down goals & analyze habits',
          },
        ].map(({ icon: Icon, text }) => (
          <div key={text} className="flex items-start gap-2.5 text-xs leading-relaxed text-text-secondary">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary-light" />
            <span>{text}</span>
          </div>
        ))}
      </div>

      <div className="space-y-3 pt-1">
        <Link to={ROUTES.SIGNUP} className="block">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            leftIcon={<UserPlus className="h-4 w-4" />}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Create Account
          </Button>
        </Link>

        <Link to={ROUTES.LOGIN} className="block">
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            leftIcon={<LogIn className="h-4 w-4" />}
          >
            Log In to Existing Account
          </Button>
        </Link>
      </div>
    </div>
  );
}
