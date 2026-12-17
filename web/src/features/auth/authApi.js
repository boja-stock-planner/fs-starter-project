import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useCurrentAdmin() {
  return useQuery({
    queryKey: ['admin'],
    queryFn: async () => (await httpClient.get('/auth/saya')).data.data,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (credentials) =>
      (await httpClient.post('/auth/masuk', credentials)).data.data,
    onSuccess: (admin) => queryClient.setQueryData(['admin'], admin),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => httpClient.post('/auth/keluar'),
    onSuccess: () => queryClient.clear(),
  });
}
