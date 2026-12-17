import { mlResponseError, mlTimeout, mlUnavailable } from './mlErrors.js';

function toForecast(forecast) {
  return {
    model: forecast.model,
    dataSampai: forecast.data_sampai,
    metrik: forecast.metrik,
    hasil: forecast.hasil.map(({ produk_id: produkId, ...baris }) => ({ produkId, ...baris })),
  };
}

function connectionError(error, path) {
  if (error.name === 'TimeoutError') return mlTimeout(path === '/ask');
  return mlUnavailable();
}

async function requestMl(config, path, body) {
  let response;
  try {
    response = await fetch(new URL(path, config.mlBaseUrl), {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', 'X-Internal-Key': config.mlInternalKey },
      ...(body && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(config.mlTimeoutMs),
    });
  } catch (error) {
    throw connectionError(error, path);
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw mlResponseError(response.status, payload?.error?.code);
  }
  try {
    return await response.json();
  } catch (error) {
    throw connectionError(error, path);
  }
}

export function createHttpMlClient(config) {
  return {
    async checkHealth() {
      const health = await requestMl(config, '/health');
      return { isReady: health.ok, modelForecast: health.modelForecast, modelIntent: health.modelIntent };
    },
    async requestForecast({ orders, horizonHari }) {
      const payload = { orders: orders.map(({ produkId, ...order }) => ({ ...order, produk_id: produkId })), horizon_hari: horizonHari, model: 'auto' };
      return toForecast(await requestMl(config, '/forecast', payload));
    },
    async classifyQuestion(text) { return requestMl(config, '/classify', { text }); },
    async askQuestion(question) { return requestMl(config, '/ask', question); },
  };
}
