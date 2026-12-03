import { BarChart3, CheckSquare, Home, Timer, User } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { ROUTES } from '@/routes/paths';
import { cn } from '@/utils';

const mobileNavItems = [
  { label: 'Home', to: ROUTES.DASHBOARD, icon: Home },
  { label: 'Focus', to: ROUTES.TIMER, icon: Timer },
  { label: 'Tasks', to: ROUTES.ACTIVITIES, icon: CheckSquare },
  { label: 'Insights', to: ROUTES.INSIGHTS, icon: BarChart3 },
  { label: 'Profile', to: ROUTES.PROFILE, icon: User },
];

/**
 * Floating mobile navigation pill adapted from Android FocusFlowBottomBar.kt.
 * Hidden on md+ viewports where the Sidebar/Drawer takes over.
 */
export function MobileBottomBar() {
  return (
    <nav
      className="fixed inset-x-0 bottom-3 z-40 mx-auto max-w-md px-3 md:hidden"
      aria-label="Mobile Navigation"
    >
      <div className="flex h-15 items-center justify-around rounded-3xl border border-border bg-surface/95 px-1.5 py-1.5 shadow-2xl backdrop-blur-md">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex h-full flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-semibold transition-all duration-150',
                  isActive
                    ? 'border border-primary/35 bg-primary-subtle text-primary-light'
                    : 'text-muted hover:text-text'
                )
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
