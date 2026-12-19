import { useMutation, useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';
export function useTanyaAi() {
  return useMutation({
    mutationFn: async (body) =>
      (await httpClient.post('/ai/tanya', body)).data.data,
  });
}
export function useAiHistory(page, enabled) {
  return useQuery({ queryKey: ['ai-riwayat', page], queryFn: async () => (await httpClient.get('/ai/riwayat', { params: { page } })).data, enabled });
}
