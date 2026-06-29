import type { ReactElement } from 'react';
import { Navigate } from 'react-router-dom';
import { EmptyState } from '@/components/empty-state';
import { LoadingSkeleton } from '@/components/loading-skeleton';
import { useAuthUser } from '@/hooks/use-auth';
import { getDefaultPathForRole, hasRole } from '@/lib/permissions';
import type { Role } from '@/types/api';

type RoleRouteProps = {
  allowedRoles: Role[];
  children: ReactElement;
  mode?: 'redirect' | 'message';
};

export const RoleRoute = ({ allowedRoles, children, mode = 'redirect' }: RoleRouteProps) => {
  const userQuery = useAuthUser();

  if (userQuery.isLoading) return <LoadingSkeleton variant="page" />;
  if (!userQuery.data) return <Navigate to="/login" replace />;
  if (hasRole(userQuery.data, allowedRoles)) return children;

  if (mode === 'message') {
    return <EmptyState title="Access unavailable" description="Your role does not have permission to open this page." />;
  }

  return <Navigate to={getDefaultPathForRole(userQuery.data.role)} replace />;
};
