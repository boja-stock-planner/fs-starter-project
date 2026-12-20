const PLAN_VERBS = /\b(buat|buatkan|simpan|rencanakan|jadwalkan)\b/i;
const PLAN_NOUNS = /\b(rencana|jadwal|produksi)\b/i;
const QUESTION_WORDS = /\b(kenapa|mengapa|bagaimana|gimana|apakah|berapa)\b/i;
const ALLOWED_STATUSES = new Set(['ok', 'template']);
const UNIT_BY_JENIS = { sachet: 'pcs', kiloan: 'kg' };

export function isPlanRequest(pertanyaan) {
  if (typeof pertanyaan !== 'string' || QUESTION_WORDS.test(pertanyaan)) return false;
  return PLAN_VERBS.test(pertanyaan) && PLAN_NOUNS.test(pertanyaan);
}

function isValidAmount(jumlah, unit) {
  if (!Number.isFinite(jumlah) || jumlah <= 0) return false;
  if (unit === 'pcs') return Number.isInteger(jumlah);
  return unit === 'kg';
}

function matchesProductJenis(produk, unit) {
  if (produk === undefined) return true;
  if (!produk?.jenis) return false;
  return UNIT_BY_JENIS[produk.jenis] === unit;
}

function missingProductClarification(daftarProduk) {
  const pilihan = daftarProduk.map((entry) => entry.nama);
  return {
    status: 'tanya_balik',
    jawaban: 'Racikan mana yang ingin dibuatkan rencana produksi?',
    ...(pilihan.length && { pilihan }),
    sumber: [],
  };
}

function mismatchUnitClarification(produk) {
  const satuan = UNIT_BY_JENIS[produk.jenis] === 'pcs' ? 'sachet' : 'kg';
  return {
    status: 'tanya_balik',
    jawaban: `${produk.nama} menggunakan satuan ${satuan}. Sebutkan jumlah dalam ${satuan}.`,
    sumber: [],
  };
}

function buildPlanGapClarification(filter, produk, daftarProduk) {
  if (!filter?.produkId) return missingProductClarification(daftarProduk);
  if (!isValidAmount(filter.jumlah, filter.unit)) {
    return {
      status: 'tanya_balik',
      jawaban: 'Sebutkan jumlah dan satuan (sachet atau kg) untuk rencana produksi ini.',
      sumber: [],
    };
  }
  if (produk && !matchesProductJenis(produk, filter.unit)) return mismatchUnitClarification(produk);
  return null;
}

export function findPlanClarification(input) {
  if (!input || input.intent !== 'data_produksi' || !isPlanRequest(input.pertanyaan)) return null;
  return buildPlanGapClarification(input.filter, input.produk, input.daftarProduk ?? []);
}

function isProposalReady(input) {
  if (!input || !isPlanRequest(input.pertanyaan)) return false;
  return input.intent === 'data_produksi' && ALLOWED_STATUSES.has(input.status);
}

export function buildProductionProposal(input) {
  if (!isProposalReady(input)) return null;
  const { filter, produk } = input;
  if (!filter?.produkId || !isValidAmount(filter.jumlah, filter.unit)) return null;
  if (!matchesProductJenis(produk, filter.unit)) return null;
  return {
    jenis: 'hitung_produksi',
    produkId: filter.produkId,
    jumlah: filter.jumlah,
    unit: filter.unit,
  };
}
