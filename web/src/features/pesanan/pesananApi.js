import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function usePesanan(filter) {
  return useQuery({ queryKey: ['pesanan', filter], queryFn: async () => (await httpClient.get('/pesanan', { params: filter })).data });
}
export function useDetailPesanan(id) {
  return useQuery({ queryKey: ['pesanan', id], queryFn: async () => (await httpClient.get(`/pesanan/${id}`)).data.data, enabled: Boolean(id) });
}
export function usePilihanPesanan({ enabled = true } = {}) {
  return useQuery({ queryKey: ['pilihan-pesanan'], enabled, queryFn: async () => {
    const [pemesan, produk] = await Promise.all([httpClient.get('/pemesan'), httpClient.get('/produk')]);
    return { pemesan: pemesan.data.data.filter((row) => row.aktif), produk: produk.data.data.filter((row) => row.aktif) };
  } });
}
export function useCreatePesanan() {
  const client = useQueryClient();
  return useMutation({ mutationFn: async ({ pesanan, kunci }) => (await httpClient.post('/pesanan', pesanan, { headers: { 'Idempotency-Key': kunci } })).data.data,
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: ['pesanan'] }), client.invalidateQueries({ queryKey: ['kalender-produksi'] })]) });
}
export function useChangePesanan(id) {
  const client = useQueryClient();
  return useMutation({ mutationFn: async ({ aksi, body }) => {
    if (aksi === 'batal') return (await httpClient.post(`/pesanan/${id}/batal`, body)).data;
    return (await httpClient.patch(`/pesanan/${id}`, body)).data;
  }, onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: ['pesanan'] }), client.invalidateQueries({ queryKey: ['kalender-produksi'] })]) });
}
export function useFulfillment(id) {
  const client = useQueryClient();
  return useMutation({ mutationFn: async ({ aksi, body, kunci }) => {
    const config = kunci ? { headers: { 'Idempotency-Key': kunci } } : undefined;
    return (await httpClient.post(`/pesanan/${id}/${aksi}`, body, config)).data.data;
  }, onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: ['pesanan'] }), client.invalidateQueries({ queryKey: ['kalender-produksi'] })]) });
}
export function useSaranPesanan() {
  return useMutation({ mutationFn: async (pemesanId) => (await httpClient.get('/pesanan/saran', { params: { pemesanId } })).data.data });
}
export function useExportPesanan() {
  return useMutation({ mutationFn: async (filter) => (await httpClient.get('/pesanan/export.xlsx', { params: filter, responseType: 'blob' })).data });
}

export function useCekOngkir() {
  return useMutation({ mutationFn: async ({ pemesanId, baris }) => {
    const { beratGram } = (await httpClient.post('/ongkir/berat', { baris })).data.data;
    return (await httpClient.get('/ongkir', { params: { pemesanId, beratGram } })).data.data;
  } });
}
export function useResi(id) {
  const client = useQueryClient();
  return useMutation({ mutationFn: async (body) => (await httpClient.post(`/pesanan/${id}/resi`, body)).data.data,
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: ['pesanan'] }), client.invalidateQueries({ queryKey: ['kalender-produksi'] })]) });
}
export function useLacak(id) {
  return useMutation({ mutationFn: async () => (await httpClient.get(`/pesanan/${id}/lacak`)).data.data });
}

export function useRingkasanPesanan() {
  return useQuery({ queryKey: ['pesanan', 'ringkasan'], queryFn: async () => (await httpClient.get('/pesanan/ringkasan')).data.data });
}
