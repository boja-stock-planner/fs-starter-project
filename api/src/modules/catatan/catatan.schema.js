import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';
const schema = Joi.object({ bagian: Joi.string().trim().allow(''), page: Joi.number().integer().min(1), limit: Joi.number().integer().min(1) });
export function validateCatatan(query) {
  const { value, error } = schema.validate(query);
  if (error) throw validationError({ query: 'Periksa isian.' });
  return value;
}
