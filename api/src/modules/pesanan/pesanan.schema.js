import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';
import { PERSEN_PENUH } from './pesanan.rules.js';

const schema = Joi.object({
  pemesanId: Joi.string().guid().required(),
  tanggal: Joi.string().isoDate().required(),
  baris: Joi.array().items(Joi.object({
    produkId: Joi.string().required(),
    qty: Joi.number().positive().required(),
  })).unique('produkId').min(1).required(),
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
  bayar: Joi.string().valid('belum', 'sebagian', 'lunas'),
  pemesanId: Joi.string().guid(),
  dari: date,
  sampai: date,
  urut: Joi.string().valid('baru', 'lama', 'nilai').default('baru'),
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1),
});
export function validateQuery(query) {
  const { value, error } = querySchema.validate(query);
  if (error || (value.dari && value.sampai && value.dari > value.sampai)) throw validationError({ query: 'Periksa isian.' });
  return value;
}
