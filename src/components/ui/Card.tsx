import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils';
import { Button } from './Button';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddingMap = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  interactive = false,
  padding = 'md',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-surface text-text shadow-[var(--ff-shadow-sm)]',
        paddingMap[padding],
        interactive &&
          'ff-card-3d cursor-pointer hover:border-border-strong hover:bg-surface-hover hover:shadow-[var(--ff-shadow-md)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('mb-4 flex items-start justify-between gap-3', className)}>{children}</div>;
}

export function CardEyebrow({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <p
      className={cn(
        'text-[11px] font-bold tracking-[0.12em] text-primary-light uppercase',
        className
      )}
    >
      {children}
    </p>
  );
}

export function CardTitle({ className, children }: { className?: string; children: ReactNode }) {
  return <h3 className={cn('text-base font-bold text-text', className)}>{children}</h3>;
}

export function CardDescription({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn('text-xs leading-relaxed text-muted', className)}>{children}</p>;
}

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: ReactNode;
  accent?: 'primary' | 'cyan' | 'success' | 'warning' | 'coral';
  onClick?: () => void;
  className?: string;
}

const accentBg: Record<NonNullable<StatCardProps['accent']>, string> = {
  primary: 'bg-primary/15 text-primary-light',
  cyan: 'bg-cyan/15 text-cyan',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  coral: 'bg-coral/15 text-coral',
};

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accent = 'primary',
  onClick,
  className,
}: StatCardProps) {
  return (
    <Card
      interactive={Boolean(onClick)}
      onClick={onClick}
      className={cn('flex flex-col justify-between gap-3', className)}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted">{label}</span>
        <div
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-xl',
            accentBg[accent]
          )}
        >
          {icon}
        </div>
      </div>
      <div>
        <div className="ff-tabular text-2xl font-extrabold tracking-tight text-text">{value}</div>
        {subtext && <div className="mt-0.5 text-xs text-muted">{subtext}</div>}
      </div>
    </Card>
  );
}

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <Card className={cn('flex flex-col items-center justify-center py-10 text-center', className)}>
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-subtle text-primary-light">
        {icon}
      </div>
      <h4 className="text-base font-bold text-text">{title}</h4>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{description}</p>
      {actionLabel && onAction && (
        <Button size="sm" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}
