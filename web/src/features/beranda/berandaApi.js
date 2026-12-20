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
export function useProductionRhythm() {
  return useQuery({
    queryKey: ['ritme-produksi', { jenis: 'sachet' }],
    queryFn: async () => (await httpClient.get('/laporan/ritme-produksi', { params: { jenis: 'sachet' } })).data.data,
  });
}
export function useCalendarMonth(bulan) {
  return useQuery({
    queryKey: ['kalender-produksi', bulan],
    queryFn: async () => (await httpClient.get('/produksi/kalender', { params: { bulan } })).data.data,
    enabled: Boolean(bulan),
  });
}
