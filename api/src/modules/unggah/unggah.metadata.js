import Joi from 'joi';
import { calculateStatusBayar } from '../../shared/statusBayar.js';
import { InvalidUnggahanError } from './unggah.errors.js';

const MAX_RUPIAH = 2_147_483_647;
const FLOAT_ROUNDING_FACTOR = 4;
const text = Joi.string().allow('').required();
const tanggal = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).isoDate().required();
const uang = Joi.number().integer().min(0).max(MAX_RUPIAH).required();
const baris = Joi.object({ produkId: Joi.string().required(), nama: text, qty: Joi.number().positive().required(), unit: Joi.string().valid('pcs', 'kg').required(), harga: uang });
const pembayaran = Joi.object({ tanggal, nominal: Joi.number().integer().positive().max(MAX_RUPIAH).required(), cara: Joi.string().required() });
const nota = Joi.object({
  ['no']: Joi.string().required(), tanggal, pemesanKode: Joi.string().required(), pemesanNama: text, area: text,
  statusKirim: Joi.string().valid('baru', 'dikirim', 'batal').required(), statusBayar: Joi.string().valid('belum', 'sebagian', 'lunas').required(),
  dikirimPada: Joi.string().isoDate().allow(null).required(), diskon: uang, ongkir: uang, kurir: text, catatan: text,
  revisi: Joi.number().integer().min(0).required(), total: Joi.number().min(0).required(),
  baris: Joi.array().items(baris).min(1).unique('produkId').required(), pembayaran: Joi.array().items(pembayaran).required(),
});
const schema = Joi.object({ format: Joi.string().valid('boja-nota-v1').required(), nota: Joi.array().items(nota).unique('no').required() });
function invalidMetadata() { return new InvalidUnggahanError('File belum bisa dipakai. Keterangan nota tidak cocok.'); }
function hasInvalidAmounts(entry) {
  const subtotal = entry.baris.reduce((jumlah, row) => jumlah + row.qty * row.harga, 0);
  const dibayar = entry.pembayaran.reduce((jumlah, row) => jumlah + row.nominal, 0);
  const total = subtotal - entry.diskon + entry.ongkir;
  const status = calculateStatusBayar(dibayar, total);
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(total), Math.abs(entry.total)) * Math.max(1, entry.baris.length) * FLOAT_ROUNDING_FACTOR;
  return entry.diskon > subtotal || Math.abs(total - entry.total) > tolerance || dibayar > total || entry.statusBayar !== status || (entry.statusKirim === 'dikirim' && !entry.dikirimPada);
}
export function validateNotaMetadata(input) {
  const { value, error } = schema.validate(input, { convert: false });
  if (error || value.nota.some(hasInvalidAmounts)) throw invalidMetadata();
  return value.nota;
}
export function matchMetadataRow(row, metadata) {
  if (!metadata) throw invalidMetadata();
  const expected = [metadata.nota.no, metadata.nota.tanggal, metadata.nota.pemesanNama, metadata.nota.pemesanKode, metadata.nota.area, metadata.nota.total, metadata.baris.nama, metadata.baris.qty, metadata.baris.unit, metadata.baris.qty * metadata.baris.harga];
  const received = [row.no, row.tanggal, row.pemesan, row.pemesanKode, row.area, row.totalNota, row.produk, row.qty, row.unit, row.nilai];
  if (expected.some((value, index) => value !== received[index])) throw invalidMetadata();
  return { ...row, pemesanNama: row.pemesan, produkNama: row.produk, pemesan: metadata.nota.pemesanKode, produk: metadata.baris.produkId, harga: metadata.baris.harga, isClean: true };
}
function sortPembayaran(pembayaran) {
  return pembayaran.toSorted((first, second) => first.tanggal.localeCompare(second.tanggal) || first.nominal - second.nominal || first.cara.localeCompare(second.cara));
}
export function matchesRestoredNota(sebelum, metadata) {
  const fields = ['no', 'tanggal', 'pemesanKode', 'statusKirim', 'statusBayar', 'diskon', 'ongkir', 'kurir', 'catatan', 'revisi'];
  if (fields.some((field) => sebelum[field] !== metadata[field])) return false;
  if ((sebelum.dikirimPada == null) !== (metadata.dikirimPada == null)) return false;
  if (sebelum.dikirimPada && new Date(sebelum.dikirimPada).getTime() !== new Date(metadata.dikirimPada).getTime()) return false;
  const baris = metadata.baris.map(({ produkId, qty, unit, harga }) => ({ produkId, qty, unit, harga })).toSorted((first, second) => first.produkId.localeCompare(second.produkId));
  return JSON.stringify(sebelum.baris) === JSON.stringify(baris) && JSON.stringify(sebelum.pembayaran) === JSON.stringify(sortPembayaran(metadata.pembayaran));
}
