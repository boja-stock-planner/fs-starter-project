import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';
export function useCatatan(filter) {
  return useQuery({ queryKey: ['catatan', filter], queryFn: async () => (await httpClient.get('/catatan', { params: filter })).data });
}
