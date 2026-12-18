import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';
export function usePerkiraan() {
  return useQuery({
    queryKey: ['perkiraan'],
    queryFn: async () => (await httpClient.get('/perkiraan')).data,
  });
}
export function usePerkiraanDetail(id) {
  return useQuery({
    queryKey: ['perkiraan', id],
    queryFn: async () =>
      (await httpClient.get(`/perkiraan/${encodeURIComponent(id)}`)).data.data,
    enabled: Boolean(id),
  });
}
export function useRefreshPerkiraan() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (await httpClient.post('/perkiraan/refresh')).data.data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['perkiraan'] }),
  });
}
