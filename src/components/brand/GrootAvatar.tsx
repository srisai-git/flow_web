import { cn } from '@/utils';

interface GrootAvatarProps {
  size?: number;
  className?: string;
}

/**
 * Vector Groot AI companion emblem adapted from GrootLogo.kt.
 */
export function GrootAvatar({ size = 36, className }: GrootAvatarProps) {
  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-primary/35 bg-surface-variant',
        className
      )}
      style={{ width: size, height: size }}
      aria-label="Groot AI"
    >
      <svg
        width={Math.round(size * 0.64)}
        height={Math.round(size * 0.64)}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M20 36C12.5 36 9 30 9 22L7 13L12 15.5L16 8L19.5 13L24 6.5L28 14L33 11.5L31 22C31 30 27.5 36 20 36Z"
          fill="#1F1D2B"
          stroke="#8B5CF6"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19.5 13L20 20.5M12 16L14.2 19.8M28 14.5L26.2 19"
          stroke="#8B5CF6"
          strokeOpacity="0.55"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <ellipse cx="13.5" cy="22.8" rx="2.4" ry="2.7" fill="#8B5CF6" />
        <circle cx="13.5" cy="22.8" r="1.1" fill="#DDD6FE" />
        <ellipse cx="26.5" cy="22.8" rx="2.4" ry="2.7" fill="#8B5CF6" />
        <circle cx="26.5" cy="22.8" r="1.1" fill="#DDD6FE" />
        <path
          d="M17 30.5H23"
          stroke="#8B5CF6"
          strokeOpacity="0.7"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
