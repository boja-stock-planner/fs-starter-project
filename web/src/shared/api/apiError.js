const NETWORK_ERROR_MESSAGE = 'Server belum bisa dihubungi. Coba lagi sebentar.';

export function toApiError(error) {
  const response = error?.response;
  const problem = response?.data?.error;
  return {
    status: response?.status,
    code: problem?.code,
    message: typeof problem?.message === 'string' ? problem.message : NETWORK_ERROR_MESSAGE,
    fields: problem?.fields,
  };
}
