import Joi from 'joi';
import { HttpError, validationError } from './httpError.js';

const NOT_IMPLEMENTED_STATUS = 501;
export const emptyQuery = Joi.object({});

export function stubQuery(schema = emptyQuery) {
  return (req) => {
    const { error } = schema.validate(req.query);
    if (error) throw validationError({ query: 'Periksa isian.' });
    throw new HttpError(NOT_IMPLEMENTED_STATUS, 'NOT_IMPLEMENTED', 'Fitur ini belum dibuat.');
  };
}

export function stubBody(schema) {
  return (req) => {
    const { error } = schema.required().validate(req.body);
    if (error) throw validationError({ body: 'Periksa isian.' });
    throw new HttpError(NOT_IMPLEMENTED_STATUS, 'NOT_IMPLEMENTED', 'Fitur ini belum dibuat.');
  };
}
