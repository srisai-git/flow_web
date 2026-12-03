import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToast } from '@/hooks';
import type { ToastVariant } from '@/store';
import { cn } from '@/utils';

const variantConfig: Record<
  ToastVariant,
  { border: string; iconColor: string; Icon: typeof CheckCircle2 }
> = {
  success: {
    border: 'border-success/40',
    iconColor: 'text-success',
    Icon: CheckCircle2,
  },
  error: {
    border: 'border-danger/40',
    iconColor: 'text-danger',
    Icon: XCircle,
  },
  warning: {
    border: 'border-warning/40',
    iconColor: 'text-warning',
    Icon: AlertTriangle,
  },
  info: {
    border: 'border-primary/40',
    iconColor: 'text-primary-light',
    Icon: Info,
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col gap-2.5 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-sm"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const cfg = variantConfig[toast.variant];
        const Icon = cfg.Icon;
        return (
          <div
            key={toast.id}
            className={cn(
              'ff-toast-in pointer-events-auto flex items-start gap-3 rounded-2xl border bg-surface p-4 shadow-xl',
              cfg.border
            )}
          >
            <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', cfg.iconColor)} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-muted">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="cursor-pointer rounded-lg p-1 text-muted transition-colors hover:bg-surface-variant hover:text-text"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
