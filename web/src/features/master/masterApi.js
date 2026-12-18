import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useMaster(path) {
  return useQuery({
    queryKey: ['master', path],
    queryFn: async () => (await httpClient.get(path)).data.data,
    enabled: Boolean(path),
  });
}
export function useSaveMaster() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ method, path, body }) => (await httpClient[method](path, body)).data.data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['master'] }),
  });
}
