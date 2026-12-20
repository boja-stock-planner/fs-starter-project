import { mlResponseError, mlTimeout, mlUnavailable } from './mlErrors.js';

const AI_PATHS = new Set(['/ask', '/explain', '/insight']);

function toForecast(forecast) {
  return {
    model: forecast.model,
    dataSampai: forecast.data_sampai,
    metrik: forecast.metrik,
    hasil: forecast.hasil.map(({ produk_id: produkId, ...baris }) => ({ produkId, ...baris })),
  };
}

function toAskAnswer(jawaban) {
  const { template_guard: templateGuard, ...sisa } = jawaban;
  return { ...sisa, templateGuard: Boolean(templateGuard) };
}

function ensureList(value) {
  return Array.isArray(value) ? value : [];
}

function toExtractedEntities(ekstraksi) {
  return {
    produkId: ekstraksi.produk_id ?? ekstraksi.produkId ?? null,
    pemesanId: ekstraksi.pemesan_id ?? ekstraksi.pemesanId ?? null,
    area: ekstraksi.area ?? null,
    periode: ensureList(ekstraksi.periode),
    jumlah: ensureList(ekstraksi.jumlah),
    ambigu: ensureList(ekstraksi.ambigu),
  };
}

function toExplanation(jawaban) {
  return {
    penjelasan: jawaban.penjelasan ?? jawaban.jawaban ?? '',
    faktor: ensureList(jawaban.faktor),
    sumber: ensureList(jawaban.sumber),
    status: jawaban.status,
    model: jawaban.model,
    templateGuard: Boolean(jawaban.template_guard),
  };
}

function toInsight(wawasan) {
  const temuan = ensureList(wawasan.temuan).map(({ produk_id: produkId, ...sisa }) => ({
    ...(produkId && { produkId }),
    ...sisa,
  }));
  return {
    ringkasan: wawasan.ringkasan ?? '',
    temuan,
    sumber: ensureList(wawasan.sumber),
    status: wawasan.status,
    model: wawasan.model,
    templateGuard: Boolean(wawasan.template_guard),
  };
}

function connectionError(error, path) {
  if (error.name === 'TimeoutError') return mlTimeout(AI_PATHS.has(path));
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
    async extractEntities({ text, hariIni, produk, pemesan }) {
      const payload = { text, hari_ini: hariIni, produk, pemesan };
      return toExtractedEntities(await requestMl(config, '/extract', payload));
    },
    async askQuestion(question) { return toAskAnswer(await requestMl(config, '/ask', question)); },
    async explainForecast(input) {
      const { produkId, ...sisa } = input;
      return toExplanation(await requestMl(config, '/explain', { ...sisa, produk_id: produkId }));
    },
    async summarizeInsights({ mingguan }) {
      const payload = { mingguan: mingguan.map(({ produkId, ...baris }) => ({ ...baris, produk_id: produkId })) };
      return toInsight(await requestMl(config, '/insight', payload));
    },
  };
}
