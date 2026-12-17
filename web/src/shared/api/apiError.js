const NETWORK_ERROR_MESSAGE = 'Server belum bisa dihubungi. Coba lagi sebentar.';

export function toApiError(error) {
  const response = error?.response;
  const problem = response?.data?.error;
  const retryAfter = response?.headers?.['retry-after'];
  const retryAfterSeconds = /^\d+$/.test(retryAfter || '') ? Number(retryAfter) : undefined;
  return {
    status: response?.status,
    code: problem?.code,
    message: typeof problem?.message === 'string' ? problem.message : NETWORK_ERROR_MESSAGE,
    fields: problem?.fields,
    retryAfterSeconds,
  };
}
