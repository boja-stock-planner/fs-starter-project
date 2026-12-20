const DAY_MS = 86400000;
const DATE_TEXT_LENGTH = 10;
const MONDAY_OFFSET = 6;
const DAYS_PER_WEEK = 7;
const MAX_TYPO_DISTANCE = 2;
const MIN_TYPO_LENGTH = 5;
const RIBU = 1000;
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

function collectPattern(question, pattern, resolveRange) {
  const found = [];
  for (const match of question.matchAll(pattern)) {
    const range = resolveRange(match);
    if (range) found.push({ index: match.index, ...range, label: match[0] });
  }
  return found;
}

function buildDateContext(today) {
  const date = new Date(`${today}T00:00:00Z`);
  return {
    date,
    today,
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    weekday: (date.getUTCDay() + MONDAY_OFFSET) % DAYS_PER_WEEK,
  };
}

function buildPeriodMatchers(ctx) {
  return [
    [/\b(?:hari ini|tadi)\b/g, () => ({ dari: ctx.today, sampai: ctx.today })],
    [/\b(?:kemarin|kmrn)\b/g, (match) => isPrecededByUnit(match) ? null : { dari: formatDate(shiftDays(ctx.date, -1)), sampai: formatDate(shiftDays(ctx.date, -1)) }],
    [/\b(?:minggu|pekan) ini\b/g, () => ({ dari: formatDate(shiftDays(ctx.date, -ctx.weekday)), sampai: ctx.today })],
    [/\bminggu (?:lalu|kmrn|kemarin)\b/g, () => ({ dari: formatDate(shiftDays(ctx.date, -ctx.weekday - DAYS_PER_WEEK)), sampai: formatDate(shiftDays(ctx.date, -ctx.weekday - 1)) })],
    [/\b(?:bulan|bln) (?:lalu|kemarin|kmrn)\b/g, () => monthRange(ctx.year, ctx.month - 1)],
    [/\b(?:bulan|bln) ini\b/g, () => ({ dari: monthRange(ctx.year, ctx.month).dari, sampai: ctx.today })],
    [/\bbulan depan\b/g, () => monthRange(ctx.year, ctx.month + 1)],
    [/\btahun lalu\b/g, () => ({ dari: `${ctx.year - 1}-01-01`, sampai: `${ctx.year - 1}-12-31` })],
    [/\btahun ini\b/g, () => ({ dari: `${ctx.year}-01-01`, sampai: ctx.today })],
    [/\b(\d{1,4}) hari terakhir\b/g, (match) => ({ dari: formatDate(shiftDays(ctx.date, 1 - Math.max(1, Number(match[1])))), sampai: ctx.today })],
    [/\b(\d{1,3}) bulan terakhir\b/g, (match) => ({ dari: monthRange(ctx.year, ctx.month - (Math.max(1, Number(match[1])) - 1)).dari, sampai: ctx.today })],
  ];
}

function isPrecededByUnit(match) {
  const before = match.input.slice(0, match.index).trimEnd();
  return /\b(?:minggu|bulan|bln)$/.test(before);
}

function findNamedMonths(question, year) {
  const monthPattern = new RegExp(`\\b(${MONTH_NAMES.join('|')})(?: (\\d{4}))?\\b`, 'g');
  return collectPattern(question, monthPattern, (match) => {
    const monthIndex = MONTH_NAMES.indexOf(match[1]);
    return monthRange(Number(match[2] ?? year), monthIndex);
  });
}

function findPeriods(question, today) {
  const ctx = buildDateContext(today);
  const periods = buildPeriodMatchers(ctx).flatMap(([pattern, resolver]) => collectPattern(question, pattern, resolver));
  periods.push(...findNamedMonths(question, ctx.year));
  periods.sort((first, second) => first.index - second.index);
  return periods.map(({ dari, sampai, label }) => ({ dari, sampai, label }));
}

const PLACEHOLDER_TOKEN = /^\[[^\]]+\]$/;

function normalizeWords(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}[\]]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function editDistance(first, second) {
  let previous = Array.from({ length: second.length + 1 }, (unused, index) => index);
  for (let row = 1; row <= first.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= second.length; column += 1) {
      const substitution = first[row - 1] === second[column - 1] ? 0 : 1;
      current[column] = Math.min(current[column - 1] + 1, previous[column] + 1, previous[column - 1] + substitution);
    }
    previous = current;
  }
  return previous[second.length];
}

function wordsMatch(nameWord, candidate) {
  if (!candidate) return false;
  if (candidate === nameWord) return true;
  if (PLACEHOLDER_TOKEN.test(nameWord) || PLACEHOLDER_TOKEN.test(candidate)) return false;
  return nameWord.length >= MIN_TYPO_LENGTH && editDistance(nameWord, candidate) <= MAX_TYPO_DISTANCE;
}

function matchesName(questionWords, name) {
  const nameWords = normalizeWords(name);
  if (!nameWords.length || nameWords.every((word) => PLACEHOLDER_TOKEN.test(word))) return false;
  return questionWords.some((unused, start) =>
    nameWords.every((nameWord, offset) => wordsMatch(nameWord, questionWords[start + offset])),
  );
}

function parseAliases(alias) {
  if (Array.isArray(alias)) return alias.filter(Boolean);
  return String(alias ?? '').split(';').map((entry) => entry.trim()).filter(Boolean);
}

function matchProducts(questionWords, produkList) {
  const full = produkList.filter((entry) => matchesName(questionWords, entry.nama));
  if (full.length) return full;
  return produkList.filter((entry) => {
    if (parseAliases(entry.alias).some((alias) => matchesName(questionWords, alias))) return true;
    const shortName = entry.nama.replace(/^(jamu|bubuk)\s+/i, '');
    return shortName !== entry.nama && matchesName(questionWords, shortName);
  });
}

function matchCustomers(questionWords, pemesanList) {
  const full = pemesanList.filter((entry) => matchesName(questionWords, entry.nama));
  if (full.length) return full;
  return pemesanList.filter((entry) => {
    const shortName = entry.nama.replace(/^(warung|kedai|toko|kafe)\s+/i, '');
    return shortName !== entry.nama && matchesName(questionWords, shortName);
  });
}

function normalizeUnit(rawUnit) {
  const lower = rawUnit.toLowerCase();
  if (lower === 'kg') return 'kg';
  if (lower === 'gram' || lower === 'gr' || lower === 'g') return 'gram';
  return 'sachet';
}

function parseQuantityValue(rawNumber, rawUnit) {
  const lower = rawUnit.toLowerCase();
  const usesDecimal = lower === 'kg' || lower === 'gram' || lower === 'gr' || lower === 'g';
  const normalized = usesDecimal ? rawNumber.replace(',', '.') : rawNumber.replace(/[.,]/g, '');
  const numeric = Number(normalized) * (lower === 'rb' ? RIBU : 1);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
}

function findQuantities(text) {
  const found = [];
  for (const match of text.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(sachet|pcs|kg|gram|gr|g|rb)\b/gi)) {
    const nilai = parseQuantityValue(match[1], match[2]);
    if (nilai !== null) found.push({ nilai, satuan: normalizeUnit(match[2]) });
  }
  return found;
}

function buildAmbiguities(produkMatches, pemesanMatches) {
  const ambigu = [];
  if (produkMatches.length > 1) ambigu.push({ jenis: 'produk', kandidat: produkMatches.map((entry) => entry.id) });
  if (pemesanMatches.length > 1) ambigu.push({ jenis: 'pemesan', kandidat: pemesanMatches.map((entry) => entry.id) });
  return ambigu;
}

export function extractMockEntities({ text, hariIni, produk = [], pemesan = [] }) {
  const questionWords = normalizeWords(text);
  const question = questionWords.join(' ');
  const produkMatches = matchProducts(questionWords, produk);
  const pemesanMatches = matchCustomers(questionWords, pemesan);
  const area = pemesan.find((entry) => entry.area && matchesName(questionWords, entry.area))?.area ?? null;
  return {
    produkId: produkMatches.length === 1 ? produkMatches[0].id : null,
    pemesanId: pemesanMatches.length === 1 ? pemesanMatches[0].id : null,
    area,
    periode: findPeriods(question, hariIni),
    jumlah: findQuantities(text),
    ambigu: buildAmbiguities(produkMatches, pemesanMatches),
  };
}
