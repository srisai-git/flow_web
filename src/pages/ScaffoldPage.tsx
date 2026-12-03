import { ArrowRight, Layers } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, CardEyebrow } from '@/components';
import { ROUTES } from '@/routes/paths';

interface ScaffoldPageProps {
  eyebrow: string;
  title: string;
  description: string;
  endpoints: string[];
  roleScope: string;
}

/**
 * Clean route placeholder verifying layout & routing structure before feature development.
 */
export function ScaffoldPage({
  eyebrow,
  title,
  description,
  endpoints,
  roleScope,
}: ScaffoldPageProps) {
  const navigate = useNavigate();

  return (
    <Card padding="lg" className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardEyebrow>{eyebrow}</CardEyebrow>
          <h2 className="text-2xl font-extrabold tracking-tight text-text">{title}</h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted">{description}</p>
        </div>
        <Badge variant="primary">{roleScope}</Badge>
      </div>

      <div className="rounded-xl border border-border bg-surface-variant p-4">
        <p className="mb-2 text-[11px] font-bold tracking-wider text-muted uppercase">
          Mapped Backend Endpoints (Ready for Feature Phase)
        </p>
        <div className="flex flex-wrap gap-2">
          {endpoints.map((ep) => (
            <code
              key={ep}
              className="rounded-lg border border-border bg-surface px-2.5 py-1 font-mono text-xs text-primary-light"
            >
              {ep}
            </code>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Button
          variant="secondary"
          leftIcon={<Layers className="h-4 w-4" />}
          onClick={() => navigate(ROUTES.DESIGN_SYSTEM)}
        >
          View Design System
        </Button>
        <Button
          variant="outline"
          rightIcon={<ArrowRight className="h-4 w-4" />}
          onClick={() => navigate(ROUTES.DASHBOARD)}
        >
          Back to Dashboard
        </Button>
      </div>
    </Card>
  );
}
