import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useLaporan() {
  return useQuery({ queryKey: ['laporan'], queryFn: async () => (await httpClient.get('/laporan')).data.data });
}
