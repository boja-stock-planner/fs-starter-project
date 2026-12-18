import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useGudang() {
  return useQuery({ queryKey: ['gudang'], queryFn: async () => (await httpClient.get('/gudang')).data.data });
}
