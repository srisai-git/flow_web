import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Server, Sparkles } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardTitle,
  FocusFlowLogo,
} from '@/components';
import { dashboardService, getErrorMessage } from '@/services';
import type { HealthCheckResponse } from '@/types';

export function AboutPage() {
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const checkHealth = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await dashboardService.getHealth();
      setHealth(res);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to contact health.php.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    dashboardService
      .getHealth()
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch((err) => {
        if (active) setErrorMessage(getErrorMessage(err, 'Failed to contact health.php.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card padding="lg" className="space-y-4">
        <div className="overflow-hidden rounded-2xl border border-border/80 shadow-[var(--ff-shadow-md)]">
          <img
            src="/images/hero-focus-3d.jpg"
            alt="FocusFlow 3D Workspace"
            loading="lazy"
            decoding="async"
            className="h-44 w-full object-cover sm:h-52"
          />
        </div>
        <FocusFlowLogo size={42} showWordmark subtitle="Web Workspace • Synced with Android" />
        <p className="text-sm leading-relaxed text-muted">
          FocusFlow Web connects directly to your existing PHP &amp; MySQL backend (`flow_backend`)
          so tasks, habits, focus sessions, distractions, and Groot AI insights remain synchronized
          between desktop and Android.
        </p>
      </Card>

      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardEyebrow>Live Diagnostics</CardEyebrow>
            <CardTitle className="mt-1">Backend &amp; AI Health Check</CardTitle>
            <CardDescription>Live response from GET health.php</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            isLoading={isLoading}
            leftIcon={!isLoading ? <RefreshCw className="h-3.5 w-3.5" /> : undefined}
            onClick={checkHealth}
          >
            Re-check
          </Button>
        </div>

        {errorMessage && (
          <p className="rounded-xl border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-xs text-danger">
            {errorMessage}
          </p>
        )}

        {health && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-surface-variant/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted">API Status</span>
                <CheckCircle2 className="h-4 w-4 text-success" />
              </div>
              <Badge variant={health.status === 'healthy' ? 'success' : 'warning'} className="mt-2">
                {health.status}
              </Badge>
            </div>

            <div className="rounded-xl border border-border bg-surface-variant/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted">MySQL Database</span>
                <Server className="h-4 w-4 text-cyan" />
              </div>
              <Badge
                variant={health.checks.database?.status === 'up' ? 'success' : 'danger'}
                className="mt-2"
              >
                {health.checks.database?.status ?? 'unknown'}
              </Badge>
            </div>

            <div className="rounded-xl border border-border bg-surface-variant/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted">Groot AI Service</span>
                <Sparkles className="h-4 w-4 text-primary-light" />
              </div>
              <Badge
                variant={health.checks.groot_ai?.status === 'up' ? 'success' : 'warning'}
                className="mt-2"
              >
                {health.checks.groot_ai?.status ?? 'unknown'}
              </Badge>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
