import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';

const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).isoDate().required();
const baris = Joi.array().items(Joi.object({ produkId: Joi.string().required(), rencana: Joi.number().integer().positive().required() })).unique('produkId').min(1).required();
const createSchema = Joi.object({ mulai: date, baris });
const changeSchema = createSchema.keys({ alasan: Joi.string().trim().required() });
const bulanSchema = Joi.object({ bulan: Joi.string().pattern(/^\d{4}-(0[1-9]|1[0-2])$/).required() });
function validate(schema, input) {
  const { value, error } = schema.validate(input, { convert: false });
  if (error) throw validationError({ [error.details[0].path[0]]: 'Periksa isian.' });
  return value;
}
export const validateProduksi = (body) => validate(createSchema, body);
export const validatePerubahan = (body) => validate(changeSchema, body);
export const validateBulan = (query) => validate(bulanSchema, query);
