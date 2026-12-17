import { readFileSync } from 'node:fs';

const MOCK_INTENT_SKOR = 0.5;
const forecast = JSON.parse(readFileSync(new URL('./fixtures/forecast.json', import.meta.url), 'utf8'));
const PENOLAKAN = 'Maaf, saya hanya bisa membantu soal perkiraan pesanan, isi gudang, rencana produksi, resep, penjualan dan tagihan, serta cara memakai aplikasi Boja Factory.';
const JAWABAN_CONTOH = 'Ini jawaban contoh. Tanya AI asli akan menjawab memakai data di aplikasi setelah layanan AI tersambung.';
const INTENT_KEYWORDS = [
  ['data_bisnis', ['kapan', 'pesan lagi', 'jarak', 'omzet', 'lunas']],
  ['data_perkiraan', ['percaya', 'meleset', 'akurat', 'naik', 'turun', 'tren', 'perkiraan']],
  ['data_resep', ['resep', 'takaran', 'gram per']],
  ['cara_sop', ['cara', 'gimana', 'bagaimana', 'langkah']],
  ['data_produksi', ['bahan', 'giling', 'jadwal', 'selesai', 'stok', 'gudang', 'perlu dibuat', 'produksi']],
];

function classifyQuestion(text) {
  const question = text.toLowerCase();
  const match = INTENT_KEYWORDS.find(([, keywords]) => keywords.some((keyword) => question.includes(keyword)));
  return { intent: match?.[0] || 'luar', skor: MOCK_INTENT_SKOR, model: 'mock-keyword' };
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
    sumber: [],
    status: intent === 'luar' ? 'ditolak' : 'template',
    model: 'mock',
  };
}

export function createMockMlClient() {
  return {
    async checkHealth() { return { isReady: true, modelForecast: 'mock', modelIntent: 'mock-keyword' }; },
    async requestForecast() { return requestForecast(); },
    async classifyQuestion(text) { return classifyQuestion(text); },
    async askQuestion(question) { return askQuestion(question); },
  };
}
