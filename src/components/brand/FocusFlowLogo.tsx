import { cn } from '@/utils';

interface FocusFlowLogoProps {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
}

/**
 * Official FocusFlow logo matching the Android application emblem.
 */
export function FocusFlowLogo({
  size = 36,
  showWordmark = false,
  subtitle,
  className,
}: FocusFlowLogoProps) {
  const imgSize = Math.round(size * 0.78);

  return (
    <div className={cn('inline-flex items-center gap-3 select-none', className)}>
      <div
        className="flex shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary-subtle"
        style={{ width: size, height: size }}
      >
        <img
          src="/app-logo.png"
          alt="FocusFlow logo"
          width={imgSize}
          height={imgSize}
          decoding="async"
          className="object-contain"
          style={{ width: imgSize, height: imgSize }}
        />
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
