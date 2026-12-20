import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';
import { PERSEN_PENUH } from './pesanan.rules.js';

const barisSchema = Joi.array().items(Joi.object({
  produkId: Joi.string().required(),
  qty: Joi.number().positive().required(),
})).unique('produkId').min(1).required();
const schema = Joi.object({
  pemesanId: Joi.string().guid().required(),
  tanggal: Joi.string().isoDate().required(),
  baris: barisSchema,
  diskon: Joi.object({ nilai: Joi.number().min(0).required(), satuan: Joi.string().valid('%', 'rp').required() }),
  kurir: Joi.string().allow(''),
  ongkir: Joi.number().integer().min(0),
  catatan: Joi.string().allow(''),
});
export function validatePesanan(body) {
  const { value, error } = schema.validate(body, { convert: false, abortEarly: false });
  if (error) throw validationError(Object.fromEntries(error.details.map((issue) => [issue.path.join('.'), 'Periksa isian.'])));
  if (value.diskon?.satuan === '%' && value.diskon.nilai > PERSEN_PENUH) throw validationError({ diskon: 'Periksa isian.' });
  return value;
}
const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).isoDate();
const querySchema = Joi.object({
  kirim: Joi.string().valid('baru', 'dikirim', 'batal'),
  bayar: Joi.string().valid('belum', 'sebagian', 'lunas', 'belum-lunas'),
  pemesanId: Joi.string().guid(),
  dari: date,
  sampai: date,
  urut: Joi.string().valid('baru', 'lama', 'nilai').default('baru'),
  page: Joi.alternatives().try(Joi.number().integer().min(1), Joi.string().pattern(/^[1-9]\d*$/)),
  limit: Joi.alternatives().try(Joi.number().integer().min(1), Joi.string().pattern(/^[1-9]\d*$/)),
});
export function validateQuery(query) {
  const { value, error } = querySchema.validate(query, { convert: false });
  if (error || (value.dari && value.sampai && value.dari > value.sampai)) throw validationError({ query: 'Periksa isian.' });
  return value;
}

const koreksiSchema = Joi.object({ baris: barisSchema, alasan: Joi.string().trim().required() });
const batalSchema = Joi.object({ alasan: Joi.string().trim().required() });
export function validateKoreksi(body) {
  const { value, error } = koreksiSchema.validate(body, { convert: false });
  if (error) throw validationError({ [error.details[0].path[0]]: 'Periksa isian.' });
  return value;
}
export function validateBatal(body) {
  const { value, error } = batalSchema.validate(body, { convert: false });
  if (error) throw validationError({ alasan: 'Alasan wajib diisi.' });
  return value;
}
const tanggalSchema = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).isoDate().required();
const kirimSchema = Joi.object({ tanggal: tanggalSchema });
const pembayaranSchema = Joi.object({ tanggal: tanggalSchema, nominal: Joi.number().integer().positive().required(), cara: Joi.string().trim().required() });
export function validateKirim(body) {
  const { value, error } = kirimSchema.validate(body, { convert: false });
  if (error) throw validationError({ tanggal: 'Periksa isian.' });
  return value;
}
export function validatePembayaran(body) {
  const { value, error } = pembayaranSchema.validate(body, { convert: false });
  if (error) throw validationError({ [error.details[0].path[0]]: 'Periksa isian.' });
  return value;
}
const saranSchema = Joi.object({ pemesanId: Joi.string().guid().required() });
export function validateSaran(query) {
  const { value, error } = saranSchema.validate(query);
  if (error) throw validationError({ pemesanId: 'Pilih pemesan' });
  return value;
}

const MAX_RESI_LENGTH = 100;
const resiSchema = Joi.object({ kurir: Joi.string().valid('jne', 'jnt', 'sicepat').required(), resi: Joi.string().trim().max(MAX_RESI_LENGTH).required() });
export function validateResi(body) {
  const { value, error } = resiSchema.validate(body);
  if (error) throw validationError({ [error.details[0].path[0]]: 'Periksa isian.' });
  return value;
}
