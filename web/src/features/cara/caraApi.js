import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useCara() {
  return useQuery({ queryKey: ['cara'], queryFn: async () => (await httpClient.get('/cara')).data.data });
}
