import { useMutation } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';
export function useTanyaAi() {
  return useMutation({
    mutationFn: async (body) =>
      (await httpClient.post('/ai/tanya', body)).data.data,
  });
}
