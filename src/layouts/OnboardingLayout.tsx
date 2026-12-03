import type { ReactNode } from 'react';
import { FocusFlowLogo } from '@/components';

interface OnboardingLayoutProps {
  stepLabel?: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function OnboardingLayout({
  stepLabel = 'STEP 2 OF 2 • CUSTOMIZE',
  title,
  subtitle,
  children,
}: OnboardingLayoutProps) {
  return (
    <div className="min-h-screen bg-bg px-4 py-10 text-text sm:px-6">
      <div className="ff-animate-in mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <FocusFlowLogo size={36} showWordmark />
          <span className="rounded-full border border-primary/35 bg-primary-subtle px-3 py-1 text-[11px] font-bold tracking-wider text-primary-light uppercase">
            {stepLabel}
          </span>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-extrabold tracking-tight text-text uppercase">
              {title}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
