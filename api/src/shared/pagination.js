import Joi from 'joi';
import { validationError } from './httpError.js';

const DEFAULT_PAGE_LIMIT = 20;
const MAX_PAGE_LIMIT = 100;
const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
}).unknown();

export function parsePagination(query) {
  const { value: pagination, error } = paginationSchema.validate(query);
  if (error) throw validationError({ [error.details[0].path[0]]: 'Periksa isian.' });
  const { page, limit } = pagination;
  return { page, limit, offset: (page - 1) * limit };
}

export function toPaginationMeta({ page, limit, total }) {
  return { page, limit, total };
}
