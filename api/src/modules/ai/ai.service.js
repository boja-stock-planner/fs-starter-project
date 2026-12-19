import { mlResponseError, mlTimeout, mlUnavailable } from '../../shared/mlClient/mlErrors.js';
import { buildKonteksBisnis, buildKonteksPerkiraan, buildKonteksProduksi, findAiNames, findAiRecipe, findRecipeSecrets, insertAiHistory } from './ai.repo.js';
import { getTodayWib } from '../../shared/tanggalWib.js';
import { ensureGrounded, findAiFilter, redactRecipeContent, redactRecipeSecrets } from './ai.rules.js';
const MIN_INTENT_SCORE = 0.6;
async function askGrounded(db, mlClient, { request, classification, filter, secrets }) {
  const builders = { data_produksi: buildKonteksProduksi, data_perkiraan: buildKonteksPerkiraan, data_bisnis: buildKonteksBisnis };
  const konteks = builders[classification.intent] ? await builders[classification.intent](db, filter) : {};
  const safeContext = redactRecipeContent(konteks, secrets);
  const answer = await mlClient.askQuestion({
    pertanyaan: request.pertanyaan,
    halaman: request.halaman,
    intent: classification.intent,
    konteks: safeContext,
  });
  const grounded = ensureGrounded(answer, safeContext, request.pertanyaan);
  if (!grounded.sumber?.length && builders[classification.intent]) {
    grounded.sumber = Object.keys(konteks).map((key) => key === 'saran' ? 'saran-produksi' : key);
  }
  return grounded;
}
async function saveAiHistory(db, entry) {
  try {
    const secrets = await findRecipeSecrets(db);
    const safeEntry = {
      ...entry,
      pertanyaan: redactRecipeSecrets(entry.pertanyaan, secrets),
      halaman: redactRecipeSecrets(entry.halaman, secrets),
      jawaban: redactRecipeSecrets(entry.jawaban ?? '', secrets),
      filter: redactRecipeContent(entry.filter ?? {}, secrets),
      sumber: redactRecipeContent(entry.sumber ?? [], secrets),
    };
    return await insertAiHistory(db, safeEntry);
  } catch {
    throw new Error('Riwayat AI gagal disimpan.');
  }
}
function toSafeAiError(error) {
  const code = error?.code;
  if (code === 'ML_TIMEOUT' || code === 'AI_TIMEOUT') return mlTimeout(true);
  if (code === 'AI_QUOTA') return mlResponseError(429, 'AI_QUOTA');
  if (code === 'ML_UNAVAILABLE') return mlUnavailable();
  return new Error('Tanya AI gagal.');
}
export async function recordFailedAi(
  db,
  request,
  { mulai = Date.now(), classification, filter } = {},
) {
  return saveAiHistory(db, {
    ...request,
    intent: classification?.intent,
    skor: classification?.skor,
    filter,
    status: 'gagal',
    latensiMs: Date.now() - mulai,
  });
}
async function classifySafeQuestion(db, mlClient, request) {
  const secrets = await findRecipeSecrets(db);
  const pertanyaan = redactRecipeSecrets(request.pertanyaan, secrets);
  const classification = request.intent ? { intent: request.intent, skor: null } : await mlClient.classifyQuestion(pertanyaan);
  return { pertanyaan, classification, secrets };
}
function describeFilter(answer, { classification, filter, daftar }) {
  if (!['data_bisnis', 'data_perkiraan', 'data_produksi'].includes(classification.intent)) return answer;
  const produk = daftar.produk.find((entry) => entry.id === filter.produkId)?.nama ?? 'semua produk';
  if (classification.intent === 'data_produksi') return { ...answer, jawaban: `Untuk ${produk}: ${answer.jawaban}` };
  const pemesan = daftar.pemesan.find((entry) => entry.id === filter.pemesanId)?.nama ?? filter.area ?? 'semua pemesan';
  return { ...answer, jawaban: `Untuk ${filter.dari} sampai ${filter.sampai}, ${produk}, ${pemesan}: ${answer.jawaban}` };
}
async function answerFiltered(db, mlClient, { request, classification, filter, daftar, secrets }) {
  if (classification.aksi === 'tanya_balik' || (classification.skor !== null && classification.skor < MIN_INTENT_SCORE)) return { status: 'tanya_balik', jawaban: 'Maksudnya yang mana?', pilihan: classification.pilihan, sumber: [] };
  if (classification.intent === 'luar') return { status: 'ditolak', jawaban: 'Maaf, saya hanya bisa membantu soal perkiraan pesanan, isi gudang, rencana produksi, resep, penjualan dan tagihan, serta cara memakai aplikasi Boja Factory.', sumber: [] };
  if (filter.pilihanProduk) return { status: 'tanya_balik', jawaban: 'Produk mana yang dimaksud?', pilihan: filter.pilihanProduk, sumber: [] };
  if (filter.pilihanPemesan) return { status: 'tanya_balik', jawaban: 'Pemesan mana yang dimaksud?', pilihan: filter.pilihanPemesan, sumber: [] };
  if (classification.intent === 'data_resep') return answerRecipe(db, filter);
  const answer = await askGrounded(db, mlClient, { request, classification, filter, secrets });
  return describeFilter(answer, { classification, filter, daftar });
}
async function answerRecipe(db, filter) {
  if (!filter.produkId) return { status: 'template', jawaban: 'Sebutkan produk yang resepnya ingin dilihat.', sumber: [] };
  const { produk, resep } = await findAiRecipe(db, filter.produkId);
  if (!produk || !resep.length) return { status: 'template', jawaban: 'Resep produk ini belum tersedia.', sumber: [] };
  const satuan = produk.jenis === 'sachet' ? 'g/sachet' : 'kg/kg';
  const bahan = resep.filter((entry) => entry.cara !== 'kemasan').map((entry) => `${entry.nama} ${entry.jumlah} ${satuan}`).join(', ');
  return { status: 'template', jawaban: `${produk.nama}: ${bahan}.`, sumber: ['resep'] };
}
export async function askAi(db, mlClient, request) {
  const mulai = Date.now();
  let classification, answer, filter;
  try {
    const safeQuestion = await classifySafeQuestion(db, mlClient, request);
    classification = safeQuestion.classification;
    const daftar = await findAiNames(db);
    filter = findAiFilter({ pertanyaan: request.pertanyaan, intent: classification.intent, daftar, hariIni: getTodayWib() });
    answer = await answerFiltered(db, mlClient, { request: { ...request, pertanyaan: safeQuestion.pertanyaan, halaman: redactRecipeSecrets(request.halaman, safeQuestion.secrets) }, classification, filter, daftar, secrets: safeQuestion.secrets });
  } catch (error) {
    await recordFailedAi(db, request, { mulai, classification, filter });
    throw toSafeAiError(error);
  }
  const entry = {
    ...request,
    ...answer,
    filter,
    intent: classification.intent,
    skor: classification.skor,
    latensiMs: Date.now() - mulai,
  };
  const id = await saveAiHistory(db, entry);
  return {
    id,
    intent: entry.intent,
    skor: entry.skor,
    status: entry.status,
    jawaban: entry.jawaban,
    sumber: entry.sumber,
    ...(entry.pilihan && { pilihan: entry.pilihan }),
    latensiMs: entry.latensiMs,
  };
}
