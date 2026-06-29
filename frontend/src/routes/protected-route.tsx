import type { ReactElement } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthSession, useAuthUser } from '@/hooks/use-auth';
import { LoadingSkeleton } from '@/components/loading-skeleton';

export const ProtectedRoute = ({ children }: { children: ReactElement }) => {
  const session = useAuthSession();
  const meQuery = useAuthUser();

  if (!session) return <Navigate to="/login" replace />;
  if (meQuery.isLoading) return <LoadingSkeleton variant="page" />;
  if (meQuery.isError || !meQuery.data) return <Navigate to="/login" replace />;
  return children;
};
