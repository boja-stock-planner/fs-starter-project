import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';

const MIN_FIELDS_WITH_REASON = 2;
const alasan = Joi.string().trim().required();
const jenis = Joi.string().valid('sachet', 'kiloan');
const tipe = Joi.string().valid('mitra', 'kafe');
const text = Joi.string().trim();
const tujuan = { tujuanOngkirId: text.allow(null), tujuanOngkirNama: text.allow(null) };
function validateTujuan(value, helpers) {
  if (Boolean(value.tujuanOngkirId) !== Boolean(value.tujuanOngkirNama)) return helpers.error('any.invalid');
  return value;
}
export const emptyMasterQuery = Joi.object({});
export const pemesanId = Joi.object({ id: Joi.string().guid().required() });
export const produkQuery = Joi.object({ jenis });
export const bahanQuery = Joi.object({ cara: Joi.string().valid('giling', 'luar', 'kemasan') });
export const produkBaru = Joi.object({
  id: text.required(),
  nama: text.required(),
  jenis: jenis.required(),
  harga: Joi.number().integer().min(0).required(),
});
export const produkPerubahan = Joi.object({
  nama: text,
  harga: Joi.number().integer().min(0),
  aktif: Joi.boolean(),
  alasan,
}).min(MIN_FIELDS_WITH_REASON);
export const pemesanBaru = Joi.object({
  kode: text.required(),
  nama: text.required(),
  area: text.required(),
  tipe: tipe.required(),
  ...tujuan,
}).and('tujuanOngkirId', 'tujuanOngkirNama').custom(validateTujuan);
export const pemesanPerubahan = Joi.object({
  nama: text,
  area: text,
  tipe,
  aktif: Joi.boolean(),
  ...tujuan,
  alasan,
}).min(MIN_FIELDS_WITH_REASON).and('tujuanOngkirId', 'tujuanOngkirNama').custom(validateTujuan);
export const resepPerubahan = Joi.object({
  bahan: Joi.array()
    .items(
      Joi.object({
        bahanId: Joi.string().guid(),
        nama: text,
        cara: Joi.string().valid('giling', 'luar', 'kemasan'),
        jumlah: Joi.number().positive().required(),
      })
        .xor('bahanId', 'nama')
        .and('nama', 'cara'),
    )
    .required(),
  alasan,
});
export function validate(schema, input) {
  const { value, error } = schema.validate(input, { abortEarly: false, convert: false });
  if (error)
    throw validationError(
      Object.fromEntries(error.details.map((issue) => [issue.path[0] || 'body', 'Periksa isian.'])),
    );
  return value;
}
