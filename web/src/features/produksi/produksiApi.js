import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useTanggalProduksi() {
  return useQuery({ queryKey: ['saran-produksi'], queryFn: async () => (await httpClient.get('/saran-produksi')).data });
}
export function useProduksi(bulan) {
  return useQuery({ queryKey: ['produksi', bulan], queryFn: async () => (await httpClient.get('/produksi', { params: { bulan } })).data.data });
}
export function useChangeProduksi(id) {
  const client = useQueryClient();
  return useMutation({ mutationFn: async (body) => (await httpClient.patch(`/produksi/${id}`, body)).data,
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: ['produksi'] }), client.invalidateQueries({ queryKey: ['kalender-produksi'] })]) });
}
export function useProductionAction(id) {
  const client = useQueryClient();
  return useMutation({ mutationFn: async ({ aksi, body }) => (await httpClient.post(`/produksi/${id}/${aksi}`, body)).data.data,
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: ['produksi'] }), client.invalidateQueries({ queryKey: ['gudang'] }), client.invalidateQueries({ queryKey: ['saran-produksi'] }), client.invalidateQueries({ queryKey: ['kalender-produksi'] })]) });
}
export function useKalenderProduksi(bulan) {
  return useQuery({ queryKey: ['kalender-produksi', bulan], queryFn: async () => (await httpClient.get('/produksi/kalender', { params: { bulan } })).data.data });
}
