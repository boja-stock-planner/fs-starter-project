import Joi from 'joi';
import { validationError } from './httpError.js';

const schema = Joi.object({});
export function validateEmptyBody(body) {
  if (schema.validate(body ?? {}, { convert: false }).error)
    throw validationError({ body: 'Periksa isian.' });
}
