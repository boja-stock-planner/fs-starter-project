import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useCurrentAkun() {
  return useQuery({
    queryKey: ['akun'],
    queryFn: async () => (await httpClient.get('/auth/saya')).data.data,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (credentials) =>
      (await httpClient.post('/auth/masuk', credentials)).data.data,
    onSuccess: (akun) => queryClient.setQueryData(['akun'], akun),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => httpClient.post('/auth/keluar'),
    onSuccess: () => queryClient.clear(),
  });
}
