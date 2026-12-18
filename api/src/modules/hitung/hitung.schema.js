import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';
const row = (amount) =>
  Joi.object({
    produkId: Joi.string().required(),
    [amount]: (amount === 'qty' ? Joi.number().integer() : Joi.number())
      .positive()
      .required(),
  });
const schema = Joi.object({
  mulai: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .isoDate(),
  sachet: Joi.array().items(row('qty')),
  kiloan: Joi.array().items(row('kg')),
}).or('sachet', 'kiloan');
export function validateHitung(body) {
  const { value, error } = schema.validate(body, { convert: false });
  if (error) throw validationError({ sachet: 'Periksa isian.' });
  const sachet = value.sachet ?? [];
  const kiloan = value.kiloan ?? [];
  if (!sachet.length && !kiloan.length)
    throw validationError({ sachet: 'Minimal 1 racikan atau 1 kiloan' });
  return {
    mulai: value.mulai,
    sachet,
    kiloan,
  };
}
