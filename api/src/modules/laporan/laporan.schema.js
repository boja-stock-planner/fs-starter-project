import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';
const date = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .isoDate();
const schema = Joi.object({
  dari: date,
  sampai: date,
  jenis: Joi.string().valid('sachet', 'kiloan'),
  pemesanId: Joi.string().guid().allow(''),
});
export function validateLaporan(query) {
  const { value, error } = schema.validate(query, { convert: false });
  if (error || (value.dari && value.sampai && value.dari > value.sampai))
    throw validationError({ query: 'Periksa isian.' });
  return value;
}
