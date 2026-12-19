const CONTOH =
  'Ini jawaban contoh. Tanya AI asli akan menjawab memakai data di aplikasi setelah layanan AI tersambung.';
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

const DAY_MS = 86400000;
const DATE_TEXT_LENGTH = 10;
const MONDAY_OFFSET = 6;
const DAYS_PER_WEEK = 7;
export const DAYS_PER_FORECAST = 30;
const MAX_TYPO_DISTANCE = 2;
const RIBU = 1000;
const MIN_TYPO_LENGTH = 5;
const MONTH_NAMES = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];

function formatDate(date) {
  return date.toISOString().slice(0, DATE_TEXT_LENGTH);
}
function shiftDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}
function monthRange(year, month) {
  return { dari: formatDate(new Date(Date.UTC(year, month, 1))), sampai: formatDate(new Date(Date.UTC(year, month + 1, 0))) };
}
function findRelativeDate(question, today) {
  const date = new Date(`${today}T00:00:00Z`);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const weekday = (date.getUTCDay() + MONDAY_OFFSET) % DAYS_PER_WEEK;
  if (/\b(hari ini|tadi)\b/.test(question)) return { dari: today, sampai: today };
  if (/\b(kemarin|kmrn)\b/.test(question) && !/\b(minggu|bulan) (kemarin|kmrn)\b/.test(question)) {
    const yesterday = formatDate(shiftDays(date, -1));
    return { dari: yesterday, sampai: yesterday };
  }
  if (/\b(minggu|pekan) ini\b/.test(question)) return { dari: formatDate(shiftDays(date, -weekday)), sampai: today };
  if (/\bminggu (lalu|kmrn)\b/.test(question)) return { dari: formatDate(shiftDays(date, -weekday - DAYS_PER_WEEK)), sampai: formatDate(shiftDays(date, -weekday - 1)) };
  return findCalendarDate(question, today);
}
function findCalendarDate(question, today) {
  const date = new Date(`${today}T00:00:00Z`);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  if (/\b(bulan|bln) (lalu|kemarin)\b/.test(question)) return monthRange(year, month - 1);
  if (/\b(bulan|bln) ini\b/.test(question)) return { dari: monthRange(year, month).dari, sampai: today };
  if (/\btahun lalu\b/.test(question)) return { dari: `${year - 1}-01-01`, sampai: `${year - 1}-12-31` };
  if (/\btahun ini\b/.test(question)) return { dari: `${year}-01-01`, sampai: today };
  return null;
}
function findDateFilter(question, intent, today) {
  const relative = findRelativeDate(question, today);
  if (relative) return relative;
  const date = new Date(`${today}T00:00:00Z`);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const lastDays = question.match(/\b(\d{1,4}) hari terakhir\b/);
  if (lastDays) return { dari: formatDate(shiftDays(date, 1 - Math.max(1, Number(lastDays[1])))), sampai: today };
  if (intent === 'data_perkiraan' && /\bbulan depan\b/.test(question)) return monthRange(year, month + 1);
  const monthIndex = MONTH_NAMES.findIndex((name) => new RegExp(`\\b${name}\\b`).test(question));
  if (monthIndex >= 0) {
    const namedYear = question.match(new RegExp(`\\b${MONTH_NAMES[monthIndex]}(?: (\\d{4}))?\\b`));
    return monthRange(Number(namedYear[1] ?? year), monthIndex);
  }
  if (intent === 'data_perkiraan') return { dari: today, sampai: formatDate(shiftDays(date, DAYS_PER_FORECAST - 1)) };
  return { dari: monthRange(year, month).dari, sampai: today };
}
function normalizeWords(text) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(/\s+/);
}
function editDistance(first, second) {
  let previous = Array.from({ length: second.length + 1 }, (unused, index) => index);
  for (let row = 1; row <= first.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= second.length; column += 1) {
      current[column] = Math.min(current[column - 1] + 1, previous[column] + 1, previous[column - 1] + (first[row - 1] === second[column - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[second.length];
}
function matchesName(questionWords, name) {
  const nameWords = normalizeWords(name);
  return questionWords.some((word, start) => nameWords.every((nameWord, offset) => {
    const candidate = questionWords[start + offset];
    if (!candidate) return false;
    if (candidate === nameWord) return true;
    return nameWord.length >= MIN_TYPO_LENGTH && editDistance(nameWord, candidate) <= MAX_TYPO_DISTANCE;
  }));
}
function isValidQuantity(jumlah, unit) {
  if (!Number.isFinite(jumlah) || jumlah <= 0 || jumlah > Number.MAX_SAFE_INTEGER) return false;
  return unit === 'kg' || Number.isInteger(jumlah);
}
function findProductionQuantity(question, intent) {
  if (intent !== 'data_produksi') return {};
  const match = question.match(/\b(\d+(?:[.,]\d+)?)\s*(sachet|pcs|kg|rb)\b/i);
  if (!match) return {};
  const unit = match[2].toLowerCase();
  const numberText = unit === 'kg' ? match[1].replace(',', '.') : match[1].replace(/[.,]/g, '');
  const jumlah = Number(numberText) * (unit === 'rb' ? RIBU : 1);
  if (!isValidQuantity(jumlah, unit)) return {};
  return { jumlah, unit: unit === 'kg' ? 'kg' : 'pcs' };
}
function identifyMatches(produk, pemesan) {
  return {
    ...(produk.length === 1 && { produkId: produk[0].id }),
    ...(produk.length > 1 && { pilihanProduk: produk.map((entry) => entry.nama) }),
    ...(pemesan.length === 1 && { pemesanId: pemesan[0].id }),
    ...(pemesan.length > 1 && { pilihanPemesan: pemesan.map((entry) => entry.nama) }),
  };
}
export function findAiFilter({ pertanyaan, intent, daftar, hariIni }) {
  const questionWords = normalizeWords(pertanyaan);
  const question = questionWords.join(' ');
  const namaLengkap = daftar.produk.filter((entry) => matchesName(questionWords, entry.nama));
  const namaPendek = daftar.produk.filter((entry) => {
    const aliases = (entry.alias ?? '').split(';').filter(Boolean);
    if (aliases.some((alias) => matchesName(questionWords, alias))) return true;
    const shortName = entry.nama.replace(/^(jamu|bubuk)\s+/i, '');
    return shortName !== entry.nama && matchesName(questionWords, shortName);
  });
  const produk = namaLengkap.length ? namaLengkap : namaPendek;
  const namaPemesan = daftar.pemesan.filter((entry) => matchesName(questionWords, entry.nama));
  const pemesanPendek = daftar.pemesan.filter((entry) => {
    const shortName = entry.nama.replace(/^(warung|kedai|toko|kafe)\s+/i, '');
    return shortName !== entry.nama && matchesName(questionWords, shortName);
  });
  const pemesan = namaPemesan.length ? namaPemesan : pemesanPendek;
  const area = daftar.pemesan.find((entry) => entry.area && matchesName(questionWords, entry.area))?.area;
  return {
    ...findDateFilter(question, intent, hariIni),
    ...findProductionQuantity(pertanyaan, intent),
    ...identifyMatches(produk, pemesan),
    ...(area && { area }),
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
