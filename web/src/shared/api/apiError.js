const NETWORK_ERROR_MESSAGE = 'Server belum bisa dihubungi. Coba lagi sebentar.';

function parseRetryAfter(retryAfter) {
  return /^\d+$/.test(retryAfter || '') ? Number(retryAfter) : undefined;
}

function readProblem(problem) {
  return {
    code: problem?.code,
    message: typeof problem?.message === 'string' ? problem.message : NETWORK_ERROR_MESSAGE,
    fields: problem?.fields,
  };
}

export function toApiError(error) {
  const response = error?.response;
  return {
    status: response?.status,
    ...readProblem(response?.data?.error),
    retryAfterSeconds: parseRetryAfter(response?.headers?.['retry-after']),
  };
}
