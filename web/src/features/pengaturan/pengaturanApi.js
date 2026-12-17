import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '../../shared/api/httpClient.js';

export function usePengaturan() {
  return useQuery({
    queryKey: ['pengaturan'],
    queryFn: async () => (await httpClient.get('/pengaturan')).data.data,
  });
}

export function useUpdatePengaturan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (patch) => (await httpClient.patch('/pengaturan', patch)).data.data,
    onSuccess: (pengaturan) => {
      queryClient.setQueryData(['pengaturan'], pengaturan);
      return queryClient.invalidateQueries({ queryKey: ['pengaturan'] });
    },
  });
}
