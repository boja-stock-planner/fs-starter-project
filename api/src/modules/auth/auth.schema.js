import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';

const loginSchema = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required(),
});

export function validateLogin(body) {
  const { value: credentials, error } = loginSchema.validate(body, { abortEarly: false });
  if (error)
    throw validationError(
      Object.fromEntries(error.details.map((issue) => [issue.path.join('.'), 'Wajib diisi.'])),
    );
  return credentials;
}
