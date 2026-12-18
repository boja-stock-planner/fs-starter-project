import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useUnggah() {
  return useQuery({ queryKey: ['unggah'], queryFn: async () => (await httpClient.get('/unggah')).data.data });
}
