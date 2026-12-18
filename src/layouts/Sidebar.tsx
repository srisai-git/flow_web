import {
  BarChart3,
  Bell,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  Home,
  Info,
  Palette,
  Play,
  Sparkles,
  Timer,
  TreePine,
  User,
  X,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Button, FocusFlowLogo } from '@/components';
import { useAuth } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import { cn, resolveImageUrl } from '@/utils';
import { SignOutButton } from './SignOutButton';

interface NavItem {
  label: string;
  to: string;
  icon: typeof Home;
  matchPrefix?: string;
}

const primaryNav: NavItem[] = [
  { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: Home },
  { label: 'Focus Timer', to: ROUTES.TIMER, icon: Timer },
  { label: 'Flow Garden', to: ROUTES.GARDEN, icon: TreePine },
  { label: 'Tasks & Habits', to: ROUTES.ACTIVITIES, icon: CheckSquare, matchPrefix: '/activities' },
  { label: 'Insights', to: ROUTES.INSIGHTS, icon: BarChart3, matchPrefix: '/insights' },
  { label: 'Groot AI', to: ROUTES.GROOT_AI, icon: Sparkles },
];

const secondaryNav: NavItem[] = [
  { label: 'Profile', to: ROUTES.PROFILE, icon: User, matchPrefix: '/profile' },
  { label: 'Notifications', to: ROUTES.NOTIFICATIONS, icon: Bell },
  { label: 'Export Data', to: ROUTES.EXPORT, icon: Download },
  { label: 'About FocusFlow', to: ROUTES.ABOUT, icon: Info },
  { label: 'Design System', to: ROUTES.DESIGN_SYSTEM, icon: Palette },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const renderNavLink = (item: NavItem) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onCloseMobile}
        title={collapsed ? item.label : undefined}
        className={({ isActive }) =>
          cn(
            'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
            collapsed && 'justify-center px-2',
            isActive
              ? 'border border-primary/30 bg-primary-subtle font-semibold text-primary-light'
              : 'border border-transparent text-muted hover:bg-surface-variant hover:text-text'
          )
        }
      >
        <Icon className="h-[18px] w-[18px] shrink-0" />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </NavLink>
    );
  };

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-surface">
      <div className="flex flex-col gap-6 p-4">
        <div className="flex items-center justify-between gap-2">
          <NavLink
            to={ROUTES.HOME}
            onClick={onCloseMobile}
            className="flex items-center focus:outline-none"
          >
            <FocusFlowLogo
              size={36}
              showWordmark={!collapsed}
              subtitle={!collapsed ? 'Productivity OS' : undefined}
            />
          </NavLink>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-surface-variant hover:text-text lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted hover:bg-surface-variant hover:text-text lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <Button
          size={collapsed ? 'icon' : 'md'}
          onClick={() => {
            onCloseMobile();
            navigate(ROUTES.TIMER);
          }}
          leftIcon={<Play className="h-4 w-4 fill-current" />}
          className={cn('w-full', collapsed && 'mx-auto h-10 w-10')}
          title={collapsed ? 'Start Focus' : undefined}
        >
          {!collapsed && 'Start Focus'}
        </Button>

        <nav className="space-y-5" aria-label="Primary Navigation">
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-bold tracking-[0.14em] text-muted uppercase">
                Workspace
              </p>
            )}
            {primaryNav.map(renderNavLink)}
          </div>

          <div className="border-t border-border pt-4">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-bold tracking-[0.14em] text-muted uppercase">
                Account & Tools
              </p>
            )}
            <div className="space-y-1">{secondaryNav.map(renderNavLink)}</div>
          </div>
        </nav>
      </div>

      <div className="space-y-2 border-t border-border p-3">
        <NavLink
          to={ROUTES.PROFILE}
          onClick={onCloseMobile}
          className={cn(
            'flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-surface-variant',
            collapsed && 'justify-center'
          )}
        >
          {(() => {
            const avatarUrl = resolveImageUrl(user?.avatar_url || user?.avatar);
            if (avatarUrl && !avatarUrl.startsWith('avatar:')) {
              return (
                <img
                  src={avatarUrl}
                  alt={user?.name || 'User avatar'}
                  loading="lazy"
                  decoding="async"
                  className="h-9 w-9 shrink-0 rounded-full border border-primary/40 object-cover"
                />
              );
            }
            return (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary-subtle text-xs font-bold text-primary-light">
                {user?.name ? user.name.slice(0, 2).toUpperCase() : 'FF'}
              </div>
            );
          })()}
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-text">
                {user?.name || 'FocusFlow User'}
              </p>
              <p className="truncate text-xs text-muted">
                {user?.email || 'Authenticated Session'}
              </p>
            </div>
          )}
        </NavLink>

        <SignOutButton
          compact={collapsed}
          onAfterTrigger={onCloseMobile}
          className={cn(
            'w-full text-muted hover:bg-danger/10 hover:text-danger',
            collapsed ? 'mx-auto flex h-9 w-9 justify-center' : 'justify-start px-3',
          )}
        />
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-border bg-surface transition-[width] duration-200 lg:block',
          collapsed ? 'w-[76px]' : 'w-64'
        )}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarBody}</div>
      </aside>

      {/* Tablet / Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-border bg-surface shadow-2xl">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
