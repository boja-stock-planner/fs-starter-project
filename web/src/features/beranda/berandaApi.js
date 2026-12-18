import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';
export function useBeranda() {
  return useQuery({
    queryKey: ['saran-produksi'],
    queryFn: async () => (await httpClient.get('/saran-produksi')).data,
  });
}
export function useUpcomingOrders() {
  return useQuery({
    queryKey: ['pola-pemesan'],
    queryFn: async () =>
      (await httpClient.get('/laporan/pola-pemesan')).data.data,
  });
}
