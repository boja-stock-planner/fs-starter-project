const CONTOH =
  'Ini jawaban contoh. Tanya AI asli akan menjawab memakai data di aplikasi setelah layanan AI tersambung.';
const DAY_MS = 86400000;
const DATE_TEXT_LENGTH = 10;
export const DAYS_PER_FORECAST = 30;

function numbersIn(text) {
  return (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((number) =>
    number.replace(/[.,]/g, ''),
  );
}

export function ensureGrounded(answer, context, question) {
  const available = new Set(numbersIn(JSON.stringify(context) + question));
  if (numbersIn(answer.jawaban).every((number) => available.has(number)))
    return answer;
  return { ...answer, status: 'template', jawaban: CONTOH, sumber: [] };
}

function formatDate(date) {
  return date.toISOString().slice(0, DATE_TEXT_LENGTH);
}

function defaultPeriod(intent, today) {
  const date = new Date(`${today}T00:00:00Z`);
  if (intent === 'data_perkiraan') {
    return { dari: today, sampai: formatDate(new Date(date.getTime() + (DAYS_PER_FORECAST - 1) * DAY_MS)) };
  }
  const monthStart = formatDate(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)));
  return { dari: monthStart, sampai: today };
}

function splitAliases(alias) {
  if (Array.isArray(alias)) return alias.map((entry) => entry.trim()).filter(Boolean);
  return String(alias ?? '').split(';').map((entry) => entry.trim()).filter(Boolean);
}

export function prepareExtractMaster(daftar) {
  return {
    produk: (daftar.produk ?? []).map(({ id, nama, alias }) => ({ id, nama, alias: splitAliases(alias) })),
    pemesan: (daftar.pemesan ?? []).map(({ id, nama, area }) => ({ id, nama, area: area ?? null })),
  };
}

export function redactExtractMaster(daftar, secrets) {
  const master = prepareExtractMaster(daftar);
  return {
    produk: master.produk.map(({ id, nama, alias }) => ({
      id,
      nama: redactRecipeContent(nama, secrets),
      alias: redactRecipeContent(alias, secrets),
    })),
    pemesan: master.pemesan.map(({ id, nama, area }) => ({
      id,
      nama: redactRecipeContent(nama, secrets),
      area: redactRecipeContent(area, secrets),
    })),
  };
}

function pickPeriod(ekstraksi, intent, hariIni) {
  const pertama = ekstraksi?.periode?.[0];
  if (!pertama?.dari || !pertama?.sampai) return defaultPeriod(intent, hariIni);
  return {
    dari: pertama.dari,
    sampai: pertama.sampai,
    ...(pertama.label && { periodeLabel: pertama.label }),
  };
}

function normalizeProductionUnit(satuan) {
  const lower = String(satuan ?? '').toLowerCase();
  if (lower === 'kg') return 'kg';
  if (lower === 'sachet' || lower === 'pcs') return 'pcs';
  return null;
}

function isValidProductionQuantity(jumlah, unit) {
  if (!Number.isFinite(jumlah) || jumlah <= 0 || jumlah > Number.MAX_SAFE_INTEGER) return false;
  return unit === 'kg' || Number.isInteger(jumlah);
}

function pickQuantity(ekstraksi, intent) {
  if (intent !== 'data_produksi') return {};
  const pertama = ekstraksi?.jumlah?.[0];
  const unit = normalizeProductionUnit(pertama?.satuan);
  if (!unit || !isValidProductionQuantity(pertama?.nilai, unit)) return {};
  return { jumlah: pertama.nilai, unit };
}

function candidateNames(candidates, list) {
  const byId = new Map((list ?? []).map((entry) => [entry.id, entry.nama]));
  return candidates.map((candidateId) => byId.get(candidateId) ?? candidateId);
}

function pickEntity(params) {
  const { ekstraksi, jenis, list } = params;
  const ambigu = (ekstraksi?.ambigu ?? []).find((entry) => entry.jenis === jenis && entry.kandidat?.length > 1);
  if (ambigu) {
    const field = jenis === 'produk' ? 'pilihanProduk' : 'pilihanPemesan';
    return { [field]: candidateNames(ambigu.kandidat, list) };
  }
  const idField = jenis === 'produk' ? 'produkId' : 'pemesanId';
  return ekstraksi?.[idField] ? { [idField]: ekstraksi[idField] } : {};
}

function pickEntities(ekstraksi, daftar) {
  return {
    ...pickEntity({ ekstraksi, jenis: 'produk', list: daftar.produk }),
    ...pickEntity({ ekstraksi, jenis: 'pemesan', list: daftar.pemesan }),
    ...(ekstraksi?.area && { area: ekstraksi.area }),
  };
}

export function buildFilterFromExtraction(ekstraksi, { intent, daftar, hariIni }) {
  return {
    ...pickPeriod(ekstraksi, intent, hariIni),
    ...pickQuantity(ekstraksi, intent),
    ...pickEntities(ekstraksi, daftar),
  };
}

function escapePattern(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function redactIngredientNames(text, secrets) {
  let sanitized = text;
  for (const secret of secrets) {
    if (secret.nama) sanitized = sanitized.replace(new RegExp(secret.nama.trim().split(/\s+/).map(escapePattern).join('[\\s\\p{P}]+'), 'giu'), '[bahan]');
  }
  return sanitized;
}

export function redactRecipeSecrets(question, secrets) {
  let sanitized = redactIngredientNames(question, secrets);
  for (const secret of secrets) {
    const jumlah = Number(secret.jumlah).toString().replace('.', '[.,]') + (Number.isInteger(Number(secret.jumlah)) ? '(?:[.,]0+)?' : '0*');
    const amount = new RegExp(`(?<![\\d.,])${jumlah}(?![\\d.,])`, 'g');
    sanitized = sanitized.replace(amount, '[takaran]');
  }
  return sanitized;
}

export function redactContextNames(konteks, secrets) {
  if (typeof konteks === 'string') return redactIngredientNames(konteks, secrets);
  if (Array.isArray(konteks)) return konteks.map((entry) => redactContextNames(entry, secrets));
  if (konteks && typeof konteks === 'object') return Object.fromEntries(Object.entries(konteks).map(([key, entry]) => [redactIngredientNames(key, secrets), redactContextNames(entry, secrets)]));
  return konteks;
}

export function redactRecipeContent(value, secrets) {
  if (typeof value === 'string') return redactRecipeSecrets(value, secrets).replaceAll('[takaran]', '[dirahasiakan]');
  if (typeof value === 'number' && secrets.some((secret) => Number(secret.jumlah) === value)) return '[dirahasiakan]';
  if (Array.isArray(value)) return value.map((entry) => redactRecipeContent(entry, secrets));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, entry]) => [redactRecipeContent(key, secrets), redactRecipeContent(entry, secrets)]));
  return value;
}
