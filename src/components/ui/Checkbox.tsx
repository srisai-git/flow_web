import { Check } from 'lucide-react';
import { cn } from '@/utils';

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({
  checked,
  onChange,
  label,
  disabled = false,
  className,
}: CheckboxProps) {
  return (
    <label
      className={cn(
        'inline-flex cursor-pointer items-center gap-2.5 select-none',
        disabled && 'cursor-not-allowed opacity-50',
        className
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-150',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
          checked
            ? 'border-primary bg-primary text-white'
            : 'border-border-strong bg-surface hover:border-primary/60'
        )}
      >
        {checked && <Check className="h-3.5 w-3.5 stroke-[2.75]" />}
      </button>
      {label && <span className="text-sm text-text">{label}</span>}
    </label>
  );
}
