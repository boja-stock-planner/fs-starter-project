import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function usePerkiraan() {
  return useQuery({ queryKey: ['perkiraan'], queryFn: async () => (await httpClient.get('/perkiraan')).data.data });
}
