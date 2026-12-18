import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';
const schema = Joi.object({
  baris: Joi.array()
    .items(
      Joi.object({
        produkId: Joi.string().required(),
        hitungan: Joi.number().integer().min(0).required(),
        alasan: Joi.string().trim(),
      }),
    )
    .unique('produkId')
    .min(1)
    .required(),
});
export function validateCount(body) {
  const { value, error } = schema.validate(body, { convert: false });
  if (error) throw validationError({ baris: 'Periksa isian.' });
  return value;
}
