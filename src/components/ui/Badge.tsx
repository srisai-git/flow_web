import type { ReactNode } from 'react';
import { cn } from '@/utils';

export type BadgeVariant =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const badgeStyles: Record<BadgeVariant, string> = {
  default: 'border-border bg-surface-variant text-text-secondary',
  primary: 'border-primary/30 bg-primary-subtle text-primary-light',
  success: 'border-success/30 bg-success/12 text-success',
  warning: 'border-warning/35 bg-warning/12 text-warning',
  danger: 'border-danger/35 bg-danger/12 text-danger',
  info: 'border-cyan/35 bg-cyan/12 text-cyan',
};

export function Badge({ variant = 'default', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        badgeStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: 'low' | 'medium' | 'high' | string }) {
  const normalized = priority.toLowerCase();
  const variant: BadgeVariant =
    normalized === 'high' ? 'danger' : normalized === 'medium' ? 'warning' : 'success';

  return (
    <Badge variant={variant} className="uppercase">
      {normalized}
    </Badge>
  );
}
