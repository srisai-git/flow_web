import { cn } from '@/utils';

interface FocusFlowLogoProps {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
}

/**
 * Geometric FocusFlow flow-clock logo adapted from the Android app mark.
 */
export function FocusFlowLogo({
  size = 36,
  showWordmark = false,
  subtitle,
  className,
}: FocusFlowLogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-3 select-none', className)}>
      <div
        className="flex shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary-subtle"
        style={{ width: size, height: size }}
      >
        <svg
          width={Math.round(size * 0.66)}
          height={Math.round(size * 0.66)}
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
        >
          {/* Outer flow arc */}
          <path
            d="M10 18.5C10 11.6 15.6 6 22.5 6C29.4 6 35 11.6 35 18.5C35 25.4 29.4 31 22.5 31C19.8 31 17.3 30.1 15.3 28.6"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            className="text-primary"
          />
          {/* Inner infinity-flow loop */}
          <path
            d="M20.5 21C14.5 21 6.5 25.5 6.5 30C6.5 32.8 9.2 34.5 11.8 33.2C15.5 31.3 15.2 18.5 19 14.2C20.9 12.1 24.1 11.5 26.8 12.8C29.6 14.2 30.8 17.5 29.6 20.6C28.4 23.7 25.2 25.4 22 24.8"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            className="text-primary-light"
          />
          {/* Clock hands */}
          <path
            d="M22.5 13.5V18.5L26 16"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-text"
          />
          <circle cx="22.5" cy="18.5" r="1.8" fill="currentColor" className="text-primary-light" />
        </svg>
      </div>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="text-base font-extrabold tracking-tight text-text">
            Focus<span className="text-primary">Flow</span>
          </span>
          {subtitle && (
            <span className="mt-1 text-[10px] font-semibold tracking-widest text-muted uppercase">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
