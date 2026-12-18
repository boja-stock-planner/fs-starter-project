import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useBeranda() {
  return useQuery({ queryKey: ['beranda'], queryFn: async () => (await httpClient.get('/beranda')).data.data });
}
