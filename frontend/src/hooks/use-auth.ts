import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authService } from '@/services/auth.service';
import { clearStoredAuth, getStoredAuth } from '@/lib/storage';
import { queryKeys } from '@/lib/query-keys';

export const useAuthSession = () => {
  const [session, setSession] = useState(getStoredAuth());

  useEffect(() => {
    const sync = () => setSession(getStoredAuth());
    window.addEventListener('auth:changed', sync);
    return () => window.removeEventListener('auth:changed', sync);
  }, []);

  return session;
};

export const useAuthUser = () => {
  const session = useAuthSession();

  return useQuery({
    queryKey: queryKeys.authUser,
    queryFn: authService.getMe,
    enabled: Boolean(session?.accessToken || session?.refreshToken),
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const session = getStoredAuth();
      if (session?.refreshToken) {
        await authService.logout(session.refreshToken).catch(() => undefined);
      }
    },
    onSettled: () => {
      clearStoredAuth();
      queryClient.clear();
    },
  });
};
