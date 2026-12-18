import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useTanyaAi() {
  return useQuery({ queryKey: ['tanya-ai'], queryFn: async () => (await httpClient.get('/tanya-ai')).data.data });
}
