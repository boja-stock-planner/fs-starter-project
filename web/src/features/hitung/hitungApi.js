import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function useHitung() {
  return useQuery({ queryKey: ['hitung'], queryFn: async () => (await httpClient.get('/hitung')).data.data });
}
