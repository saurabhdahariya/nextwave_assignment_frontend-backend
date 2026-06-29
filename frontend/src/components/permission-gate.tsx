import type { ReactNode } from 'react';
import { useAuthUser } from '@/hooks/use-auth';
import { hasRole } from '@/lib/permissions';
import type { Role } from '@/types/api';

type PermissionGateProps = {
  allowedRoles: Role[];
  children: ReactNode;
  fallback?: ReactNode;
};

export const PermissionGate = ({ allowedRoles, children, fallback = null }: PermissionGateProps) => {
  const userQuery = useAuthUser();
  return hasRole(userQuery.data, allowedRoles) ? children : fallback;
};
