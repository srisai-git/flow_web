import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import type { UserRole } from '@/types';

const ENFORCE_ROLE_GUARDS = true;

interface RoleRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function RoleRoute({ allowedRoles, children }: RoleRouteProps) {
  const { role } = useAuth();
  const location = useLocation();

  if (!ENFORCE_ROLE_GUARDS || allowedRoles.includes(role)) {
    return <>{children}</>;
  }

  if (role === 'guest') {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to={ROUTES.WELCOME} state={{ from }} replace />;
  }
  if (role === 'onboarding') {
    return <Navigate to={ROUTES.ONBOARDING} replace />;
  }
  return <Navigate to={ROUTES.DASHBOARD} replace />;
}
