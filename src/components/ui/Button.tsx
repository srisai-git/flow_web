import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-white border border-primary shadow-[0_4px_12px_rgba(139,92,246,0.35),inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-primary-hover hover:-translate-y-[1px] active:translate-y-[1px] focus-visible:ring-primary/40',
  secondary:
    'bg-surface-variant text-text border border-border shadow-[var(--ff-shadow-sm)] hover:bg-surface-hover hover:border-border-strong hover:-translate-y-[1px] active:translate-y-[1px] focus-visible:ring-primary/30',
  outline:
    'bg-transparent text-text border border-border-strong hover:bg-surface-variant focus-visible:ring-primary/30',
  ghost:
    'bg-transparent text-muted border border-transparent hover:bg-surface-variant hover:text-text focus-visible:ring-primary/30',
  danger:
    'bg-danger/12 text-danger border border-danger/35 hover:bg-danger/20 focus-visible:ring-danger/40',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-5 text-sm rounded-xl gap-2.5',
  icon: 'h-9 w-9 rounded-xl p-0 justify-center',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all duration-150 select-none',
        'cursor-pointer active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-0',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {isLoading ? (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : (
        leftIcon
      )}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
}
