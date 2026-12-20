import { readFileSync } from 'node:fs';
import { mlAiError, mlResponseError, mlTimeout, mlUnavailable } from './mlErrors.js';
import { extractMockEntities } from './mockExtract.rules.js';

const MOCK_INTENT_SKOR = 0.91;
const MOCK_AMBIGU_SKOR = 0.5;
const forecast = JSON.parse(readFileSync(new URL('./fixtures/forecast.json', import.meta.url), 'utf8'));
const PENOLAKAN = 'Maaf, saya hanya bisa membantu soal perkiraan pesanan, isi gudang, rencana produksi, resep, penjualan dan tagihan, serta cara memakai aplikasi Boja Factory.';
const JAWABAN_CONTOH = 'Ini jawaban contoh. Tanya AI asli akan menjawab memakai data di aplikasi setelah layanan AI tersambung.';
const MOCK_SUMBER = { data_produksi: ['saran-produksi', 'pengaturan'], data_perkiraan: ['perkiraan', 'polaPemesan'], data_bisnis: ['ringkasan', 'pesanan'], cara_sop: ['Panduan koreksi nota'] };
const INTENT_KEYWORDS = [
  ['data_bisnis', ['kapan', 'pesan lagi', 'jarak', 'omzet', 'lunas']],
  ['data_perkiraan', ['percaya', 'meleset', 'akurat', 'naik', 'turun', 'tren', 'perkiraan']],
  ['data_resep', ['resep', 'takaran', 'gram per']],
  ['cara_sop', ['cara', 'gimana', 'bagaimana', 'langkah']],
  ['data_produksi', ['bahan', 'giling', 'jadwal', 'selesai', 'stok', 'gudang', 'perlu dibuat', 'produksi']],
];

function classifyQuestion(text, skenario) {
  if (skenario === 'ambigu') return { intent: null, skor: MOCK_AMBIGU_SKOR, model: 'mock-keyword', aksi: 'tanya_balik', pilihan: ['data_produksi', 'data_perkiraan'] };
  if (skenario === 'resep') return { intent: 'data_resep', skor: MOCK_INTENT_SKOR, model: 'mock-keyword', aksi: 'jawab', pilihan: [] };
  const question = text.toLowerCase();
  const match = INTENT_KEYWORDS.find(([, keywords]) => keywords.some((keyword) => question.includes(keyword)));
  return { intent: match?.[0] || 'luar', skor: MOCK_INTENT_SKOR, model: 'mock-keyword', aksi: 'jawab', pilihan: [] };
}

function requestForecast() {
  return {
    model: forecast.model,
    dataSampai: forecast.data_sampai,
    metrik: forecast.metrik,
    hasil: forecast.hasil.map(({ produk_id: produkId, ...baris }) => ({ produkId, ...baris })),
  };
}

function askQuestion({ intent }) {
  return {
    intent,
    skor: MOCK_INTENT_SKOR,
    jawaban: intent === 'luar' ? PENOLAKAN : JAWABAN_CONTOH,
    sumber: MOCK_SUMBER[intent] ?? [],
    status: intent === 'luar' ? 'ditolak' : 'template',
    templateGuard: false,
    model: 'mock',
  };
}

function explainForecast({ nama, perkiraan, tren }) {
  const arah = tren?.label ?? 'mirip biasanya';
  return {
    penjelasan: `${nama ?? 'Produk ini'} diperkirakan ${perkiraan ?? 0} untuk 30 hari ke depan (${arah}).`,
    faktor: tren?.label ? [`Tren: ${tren.label}`] : [],
    sumber: ['perkiraan'],
    status: 'template',
    templateGuard: false,
    model: 'mock',
  };
}

function summarizeInsights({ mingguan }) {
  const jumlahProduk = new Set((mingguan ?? []).map((baris) => baris.produkId)).size;
  return {
    ringkasan: `Ringkasan contoh untuk ${jumlahProduk} produk.`,
    temuan: [],
    sumber: ['pesanan'],
    status: 'template',
    templateGuard: false,
    model: 'mock',
  };
}

async function simulateSkenario(config, isAsk) {
  if (config.mlMockSkenario === 'mati') throw mlUnavailable();
  if (config.mlMockSkenario === 'kuota-habis' && isAsk) throw mlResponseError(429, 'AI_QUOTA');
  if (config.mlMockSkenario === 'ai-gagal' && isAsk) throw mlAiError();
  if (config.mlMockSkenario === 'lambat') {
    await new Promise((resolve) => setTimeout(resolve, config.mlTimeoutMs));
    throw mlTimeout(isAsk);
  }
}

export function createMockMlClient(config = {}) {
  return {
    async checkHealth() {
      await simulateSkenario(config, false);
      return { isReady: true, modelForecast: 'mock', modelIntent: 'mock-keyword' };
    },
    async requestForecast() { await simulateSkenario(config, false); return requestForecast(); },
    async classifyQuestion(text) { await simulateSkenario(config, false); return classifyQuestion(text, config.mlMockSkenario); },
    async extractEntities(payload) { await simulateSkenario(config, false); return extractMockEntities(payload); },
    async askQuestion(question) { await simulateSkenario(config, true); return askQuestion(question); },
    async explainForecast(input) { await simulateSkenario(config, true); return explainForecast(input); },
    async summarizeInsights(payload) { await simulateSkenario(config, true); return summarizeInsights(payload); },
  };
}
