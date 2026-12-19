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
export function useProdukTeratas(filter) {
  return useQuery({ queryKey: ['produk-teratas', filter], queryFn: async () => (await httpClient.get('/laporan/produk-teratas', { params: filter })).data.data });
}
export function useRitmeProduksi(filter) {
  return useQuery({ queryKey: ['ritme-produksi', filter], queryFn: async () => (await httpClient.get('/laporan/ritme-produksi', { params: filter })).data.data });
}
