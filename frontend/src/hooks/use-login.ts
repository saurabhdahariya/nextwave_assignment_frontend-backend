import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authService, type LoginPayload } from '@/services/auth.service';
import { setStoredAuth } from '@/lib/storage';
import { queryKeys } from '@/lib/query-keys';

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: (response, variables) => {
      setStoredAuth({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        organizationSlug: variables.organizationSlug,
      });
      queryClient.setQueryData(queryKeys.authUser, response.user);
    },
  });
};
