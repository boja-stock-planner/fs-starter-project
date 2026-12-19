import { InvalidUnggahanError } from './unggah.errors.js';

const CLEAN_COLUMNS = [
  'no_pesan',
  'tanggal',
  'pemesan_kode',
  'produk_id',
  'qty',
  'unit',
  'harga',
  'nilai',
];
const RAW_COLUMNS = [
  'Tanggal',
  'Nama Pemesan',
  'Detail Pesanan',
  'Qty',
  'Unit',
  'Nominal',
  'No. Pesan',
];
const HEADER_SEARCH_ROWS = 3;
const ISO_DATE_LENGTH = 10;
const PANJANG_NOMOR_PESANAN = 3;
const invalidFile = (message) => new InvalidUnggahanError(message);

export function findHeader(rows) {
  let missingColumn;
  for (let index = 0; index < Math.min(rows.length, HEADER_SEARCH_ROWS); index += 1) {
    const headers = rows[index].map((cell) => String(cell ?? '').trim());
    const clean = CLEAN_COLUMNS.every((column) => headers.includes(column));
    const raw = RAW_COLUMNS.every((column) => headers.includes(column));
    if (clean || raw) return { headers, index, clean };
    if (headers.includes('Tanggal'))
      missingColumn = RAW_COLUMNS.find((column) => !headers.includes(column));
    if (headers.includes('tanggal'))
      missingColumn = CLEAN_COLUMNS.find((column) => !headers.includes(column));
  }
  if (missingColumn)
    throw invalidFile(
      `File belum bisa dipakai. Kolom ${missingColumn} tidak ditemukan di sheet Dtl_Pesanan.`,
    );
  throw invalidFile('File belum bisa dipakai. Periksa kolom di sheet Dtl_Pesanan.');
}
function formatDate(value) {
  if (value instanceof Date && !Number.isNaN(value.valueOf()))
    return value.toISOString().slice(0, ISO_DATE_LENGTH);
  const text = String(value ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, ISO_DATE_LENGTH) === text
    ? text
    : null;
}
function mapCleanRow(values) {
  return {
    // eslint-disable-next-line id-length -- no is the existing database and API field.
    no: String(values.no_pesan ?? '').trim(),
    tanggal: formatDate(values.tanggal),
    pemesan: String(values.pemesan_kode ?? '').trim(),
    produk: String(values.produk_id ?? '').trim(),
    qty: Number(values.qty),
    unit: String(values.unit ?? '').trim(),
    harga: Number(values.harga),
    nilai: Number(values.nilai),
    isClean: true,
  };
}
function formatNomor(value) {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
    return String(value).padStart(PANJANG_NOMOR_PESANAN, '0');
  }
  return String(value ?? '').trim();
}
function mapRawRow(values) {
  const qty = Number(values.Qty);
  return {
    // eslint-disable-next-line id-length -- no is the existing database and API field.
    no: formatNomor(values['No. Pesan']),
    tanggal: formatDate(values.Tanggal),
    pemesan: String(values['Nama Pemesan'] ?? '').trim(),
    pemesanKode: String(values['Kode Pemesan'] ?? '').trim(),
    area: String(values.Area ?? '').trim(),
    totalNota: Number(values.Total),
    produk: String(values['Detail Pesanan'] ?? '').trim(),
    qty,
    unit: String(values.Unit ?? '').trim(),
    harga: Number(values.Nominal) / qty,
    nilai: Number(values.Nominal),
    isClean: false,
  };
}
export function mapRow(row, header) {
  const values = Object.fromEntries(header.headers.map((name, index) => [name, row[index]]));
  return header.clean ? mapCleanRow(values) : mapRawRow(values);
}
