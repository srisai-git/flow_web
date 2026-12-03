import { ShieldCheck } from 'lucide-react';
import { cn } from '@/utils';

interface FocusShieldBadgeProps {
  active?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export function FocusShieldBadge({
  active = false,
  size = 'md',
  className,
}: FocusShieldBadgeProps) {
  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-xl border transition-colors duration-200',
        size === 'sm' ? 'h-9 w-9' : 'h-11 w-11',
        active
          ? 'border-primary/50 bg-primary text-white'
          : 'border-border bg-surface-variant text-primary-light',
        className
      )}
    >
      <ShieldCheck className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
    </div>
  );
}
