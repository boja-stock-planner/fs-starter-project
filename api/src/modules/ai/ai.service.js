import { mlAiError, mlResponseError, mlTimeout, mlUnavailable } from '../../shared/mlClient/mlErrors.js';
import { buildKonteksBisnis, buildKonteksPerkiraan, buildKonteksProduksi, findAiNames, findAiRecipe, findRecipeSecrets, insertAiHistory } from './ai.repo.js';
import { getTodayWib } from '../../shared/tanggalWib.js';
import { buildFilterFromExtraction, ensureGrounded, redactExtractMaster, redactRecipeContent, redactRecipeSecrets } from './ai.rules.js';
import { buildProductionProposal, findPlanClarification } from './ai.proposal.rules.js';
import { validateProductionProposal } from './ai.schema.js';

const MIN_INTENT_SCORE = 0.6;
const CONTEXT_BUILDERS = { data_produksi: buildKonteksProduksi, data_perkiraan: buildKonteksPerkiraan, data_bisnis: buildKonteksBisnis };

async function askGrounded(db, mlClient, { request, classification, filter, secrets }) {
  const builder = CONTEXT_BUILDERS[classification.intent];
  const konteks = builder ? await builder(db, filter) : {};
  const safeContext = redactRecipeContent(konteks, secrets);
  const answer = await mlClient.askQuestion({
    pertanyaan: request.pertanyaan,
    halaman: request.halaman,
    intent: classification.intent,
    ...(classification.skor !== null && classification.skor !== undefined && { skor: classification.skor }),
    konteks: safeContext,
  });
  const grounded = ensureGrounded(answer, safeContext, request.pertanyaan);
  if (!grounded.sumber?.length && builder) {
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
  if (code === 'AI_ERROR') return mlAiError();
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
  if (!CONTEXT_BUILDERS[classification.intent]) return answer;
  const produk = daftar.produk.find((entry) => entry.id === filter.produkId)?.nama ?? 'semua produk';
  if (classification.intent === 'data_produksi') return { ...answer, jawaban: `Untuk ${produk}: ${answer.jawaban}` };
  const pemesan = daftar.pemesan.find((entry) => entry.id === filter.pemesanId)?.nama ?? filter.area ?? 'semua pemesan';
  return { ...answer, jawaban: `Untuk ${filter.dari} sampai ${filter.sampai}, ${produk}, ${pemesan}: ${answer.jawaban}` };
}

function findIntentOutcome(classification) {
  if (classification.aksi === 'tanya_balik' || (classification.skor !== null && classification.skor < MIN_INTENT_SCORE)) {
    return { status: 'tanya_balik', jawaban: 'Maksudnya yang mana?', pilihan: classification.pilihan, sumber: [] };
  }
  if (classification.intent === 'luar') {
    return { status: 'ditolak', jawaban: 'Maaf, saya hanya bisa membantu soal perkiraan pesanan, isi gudang, rencana produksi, resep, penjualan dan tagihan, serta cara memakai aplikasi Boja Factory.', sumber: [] };
  }
  return null;
}

function findEntityClarification(filter) {
  if (filter.pilihanProduk) return { status: 'tanya_balik', jawaban: 'Produk mana yang dimaksud?', pilihan: filter.pilihanProduk, sumber: [] };
  if (filter.pilihanPemesan) return { status: 'tanya_balik', jawaban: 'Pemesan mana yang dimaksud?', pilihan: filter.pilihanPemesan, sumber: [] };
  return null;
}

async function answerRecipe(db, filter) {
  if (!filter.produkId) return { status: 'template', jawaban: 'Sebutkan produk yang resepnya ingin dilihat.', sumber: [] };
  const { produk, resep } = await findAiRecipe(db, filter.produkId);
  if (!produk || !resep.length) return { status: 'template', jawaban: 'Resep produk ini belum tersedia.', sumber: [] };
  const satuan = produk.jenis === 'sachet' ? 'g/sachet' : 'kg/kg';
  const bahan = resep.filter((entry) => entry.cara !== 'kemasan').map((entry) => `${entry.nama} ${entry.jumlah} ${satuan}`).join(', ');
  return { status: 'template', jawaban: `${produk.nama}: ${bahan}.`, sumber: ['resep'] };
}

async function extractSafeFilter(mlClient, safeQuestion, daftar) {
  const safeMaster = redactExtractMaster(daftar, safeQuestion.secrets);
  const hariIni = getTodayWib();
  const ekstraksi = await mlClient.extractEntities({ text: safeQuestion.pertanyaan, hariIni, ...safeMaster });
  return buildFilterFromExtraction(ekstraksi, { intent: safeQuestion.classification.intent, daftar, hariIni });
}

async function answerWithEntities(db, mlClient, context) {
  const { safeQuestion, request, filter, daftar } = context;
  const entityOutcome = findEntityClarification(filter);
  if (entityOutcome) return { answer: entityOutcome, produk: null };
  if (safeQuestion.classification.intent === 'data_resep') return { answer: await answerRecipe(db, filter), produk: null };
  const produk = filter.produkId ? (await findAiRecipe(db, filter.produkId)).produk ?? null : null;
  const planGap = findPlanClarification({ pertanyaan: request.pertanyaan, intent: safeQuestion.classification.intent, filter, produk, daftarProduk: daftar.produk });
  if (planGap) return { answer: planGap, produk };
  const rawAnswer = await askGrounded(db, mlClient, { request: context.safeRequest, classification: safeQuestion.classification, filter, secrets: safeQuestion.secrets });
  return { answer: describeFilter(rawAnswer, { classification: safeQuestion.classification, filter, daftar }), produk };
}

async function resolveAiTurn(db, mlClient, { request, safeQuestion, state }) {
  const safeRequest = { ...request, pertanyaan: safeQuestion.pertanyaan, halaman: redactRecipeSecrets(request.halaman, safeQuestion.secrets) };
  const shortCircuit = findIntentOutcome(safeQuestion.classification);
  if (shortCircuit) return { answer: shortCircuit, filter: {}, produk: null };
  if (safeQuestion.classification.intent === 'cara_sop') {
    const answer = await askGrounded(db, mlClient, { request: safeRequest, classification: safeQuestion.classification, filter: {}, secrets: safeQuestion.secrets });
    return { answer, filter: {}, produk: null };
  }
  const daftar = await findAiNames(db);
  const filter = await extractSafeFilter(mlClient, safeQuestion, daftar);
  state.filter = filter;
  const resolved = await answerWithEntities(db, mlClient, { safeQuestion, request, safeRequest, filter, daftar });
  return { ...resolved, filter };
}

export async function askAi(db, mlClient, request) {
  const mulai = Date.now();
  const state = { classification: undefined, filter: undefined };
  let outcome;
  try {
    const safeQuestion = await classifySafeQuestion(db, mlClient, request);
    state.classification = safeQuestion.classification;
    outcome = await resolveAiTurn(db, mlClient, { request, safeQuestion, state });
    state.filter = outcome.filter;
  } catch (error) {
    await recordFailedAi(db, request, { mulai, classification: state.classification, filter: state.filter });
    throw toSafeAiError(error);
  }
  const { classification, filter } = state;
  const entry = { ...request, ...outcome.answer, filter, intent: classification.intent, skor: classification.skor, latensiMs: Date.now() - mulai };
  const id = await saveAiHistory(db, entry);
  const usulan = validateProductionProposal(buildProductionProposal({ pertanyaan: request.pertanyaan, intent: entry.intent, status: entry.status, filter, produk: outcome.produk }));
  return { id, intent: entry.intent, skor: entry.skor, status: entry.status, jawaban: entry.jawaban, sumber: entry.sumber, ...(entry.templateGuard !== undefined && { templateGuard: entry.templateGuard }), ...(entry.pilihan && { pilihan: entry.pilihan }), ...(usulan && { usulan }), latensiMs: entry.latensiMs };
}
