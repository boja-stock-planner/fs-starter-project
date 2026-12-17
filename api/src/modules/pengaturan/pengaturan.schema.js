import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';
import { PENGATURAN_FIELDS } from './pengaturan.rules.js';

function buildFieldSchema(field) {
  if (field.type === 'weekdays')
    return Joi.array().items(Joi.number().integer().min(field.min).max(field.max)).unique().min(1);
  if (field.type === 'dates')
    return Joi.array()
      .items(
        Joi.string()
          .pattern(/^\d{4}-\d{2}-\d{2}$/)
          .isoDate(),
      )
      .unique();
  let schema = Joi.number();
  if (field.type === 'integer') schema = schema.integer();
  if (field.exclusive) schema = schema.greater(field.min);
  else schema = schema.min(field.min);
  if (field.max !== undefined)
    schema = field.exclusiveMax ? schema.less(field.max) : schema.max(field.max);
  return schema;
}

const patchSchema = Joi.object({
  nilai: Joi.object(
    Object.fromEntries(
      Object.entries(PENGATURAN_FIELDS).map(([key, field]) => [key, buildFieldSchema(field)]),
    ),
  )
    .min(1)
    .required(),
  alasan: Joi.string().trim().required(),
});

export function validatePatch(body) {
  const { value: patch, error } = patchSchema.validate(body, { abortEarly: false, convert: false });
  if (error) {
    const fields = {};
    for (const issue of error.details) {
      const key = issue.path[0] === 'nilai' ? issue.path[1] || 'nilai' : issue.path[0];
      fields[key] = key === 'alasan' ? 'Alasan wajib diisi.' : 'Periksa isian.';
    }
    throw validationError(fields);
  }
  return patch;
}
