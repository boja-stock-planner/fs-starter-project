import { useMutation } from '@tanstack/react-query';
import { toApiError } from '../../shared/api/apiError.js';
import { httpClient } from '../../shared/api/httpClient.js';

export function useUnggah() {
  return useMutation({
    mutationFn: async ({ file, mode }) => {
      const body = new FormData();
      body.append('file', file);
      return (await httpClient.post('/unggahan', body, { params: { mode } })).data.data;
    },
  });
}

export function readUnggahError(error) {
  return { ...toApiError(error), galat: error.response?.data?.error?.detail?.galat || [] };
}
