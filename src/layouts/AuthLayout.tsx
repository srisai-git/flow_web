import type { ReactNode } from 'react';
import { Clock, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FocusFlowLogo } from '@/components';
import { ROUTES } from '@/routes/paths';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

/**
 * Responsive split-screen layout for Welcome, Login, Sign Up, and Password Recovery.
 */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen bg-bg text-text lg:grid-cols-12">
      {/* Left Desktop Showcase */}
      <aside className="ff-ambient-glow relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface p-10 lg:col-span-5 lg:flex xl:col-span-6">
        <Link to={ROUTES.WELCOME} className="inline-flex w-fit focus:outline-none">
          <FocusFlowLogo size={40} showWordmark subtitle="Mindful Productivity" />
        </Link>

        <div className="max-w-md space-y-5">
          <div className="ff-float overflow-hidden rounded-2xl border border-border/80 bg-surface-variant/40 shadow-[var(--ff-shadow-lg)]">
            <img
              src="/images/hero-focus-3d.jpg"
              alt="FocusFlow 3D deep work sanctuary"
              loading="lazy"
              decoding="async"
              className="aspect-video w-full object-cover"
            />
          </div>

          <p className="text-xs font-bold tracking-[0.14em] text-primary-light uppercase">
            Deep Work Operating System
          </p>
          <h2 className="text-3xl font-extrabold tracking-tight text-text xl:text-4xl">
            Protect your attention.{' '}
            <span className="ff-gradient-text">Compound every focus block.</span>
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Synchronize focus sprints, prioritized tasks, daily habits, and Groot AI insights
            seamlessly across your Android device and desktop browser.
          </p>

          <div className="space-y-3 pt-2">
            {[
              { icon: Clock, text: 'Adaptive Pomodoro & deep-work intervals (1–720 min)' },
              { icon: ShieldCheck, text: 'Strict Focus distraction logging & accountability' },
              { icon: Sparkles, text: 'Groot AI companion with actionable workspace commands' },
            ].map(({ icon: Icon, text }) => (
              <div
                key={text}
                className="flex items-center gap-3 rounded-xl border border-border bg-surface-variant px-4 py-3 text-xs font-medium text-text-secondary"
              >
                <Icon className="h-4 w-4 shrink-0 text-primary-light" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted">FocusFlow Web • Powered by your existing PHP & MySQL backend</p>
      </aside>

      {/* Right Auth Form Column */}
      <main className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7 xl:col-span-6">
        <div className="ff-animate-in w-full max-w-md space-y-6">
          <div className="flex justify-center lg:hidden">
            <Link to={ROUTES.WELCOME} className="inline-flex focus:outline-none">
              <FocusFlowLogo size={40} showWordmark />
            </Link>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--ff-shadow-lg)] sm:p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-extrabold tracking-tight text-text">{title}</h1>
              <p className="mt-1 text-sm text-muted">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
