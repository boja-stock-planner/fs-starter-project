import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useMaster() {
  return useQuery({ queryKey: ['master'], queryFn: async () => (await httpClient.get('/master')).data.data });
}
