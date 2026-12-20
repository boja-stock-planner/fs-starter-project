import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';
export function useHitungSources() {
  return useQuery({
    queryKey: ['hitung-sumber'],
    queryFn: async () => {
      const [produk, saran] = await Promise.all([
        httpClient.get('/produk'),
        httpClient.get('/saran-produksi'),
      ]);
      return {
        produk: produk.data.data.filter((row) => row.aktif),
        saran: saran.data.data.produk,
      };
    },
  });
}
export function useHitung(body) {
  return useQuery({
    queryKey: ['hitung-produksi', body],
    queryFn: async () =>
      (await httpClient.post('/hitung-produksi', body)).data.data,
    enabled: Boolean(body.sachet.length || body.kiloan.length),
  });
}

export function useSaveProduksi() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ produksi, kunci }) => (await httpClient.post('/produksi', produksi, { headers: { 'Idempotency-Key': kunci } })).data.data,
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: ['produksi'] }), client.invalidateQueries({ queryKey: ['kalender-produksi'] })]),
  });
}
