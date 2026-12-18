import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';
export function useLaporan(filter) {
  return useQuery({
    queryKey: ['laporan', filter],
    queryFn: async () =>
      (await httpClient.get('/laporan/ringkasan', { params: filter })).data
        .data,
  });
}
export function usePolaPemesan() {
  return useQuery({
    queryKey: ['pola-pemesan'],
    queryFn: async () =>
      (await httpClient.get('/laporan/pola-pemesan')).data.data,
  });
}
