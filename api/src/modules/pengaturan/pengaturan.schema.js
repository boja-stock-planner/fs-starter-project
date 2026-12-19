import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';
const MAX_PERSEN = 100;
const HARI_TERAKHIR_DALAM_MINGGU = 6;

const patchSchema = Joi.object({
  nilai: Joi.object({
    gramPerSachet: Joi.number().greater(0),
    kemasPerHari: Joi.number().integer().min(1),
    masaSimpan: Joi.number().integer().min(1),
    jarakProduksi: Joi.number().integer().min(1),
    hariBikin: Joi.number().integer().min(1),
    gilingKgPerHari: Joi.number().greater(0),
    susutGiling: Joi.number().min(0).less(MAX_PERSEN),
    cadangan: Joi.number().min(0).max(MAX_PERSEN),
    kirimHari: Joi.number().integer().min(0),
    hariKerja: Joi.array().items(Joi.number().integer().min(0).max(HARI_TERAKHIR_DALAM_MINGGU)).unique().min(1),
    libur: Joi.array().items(Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).isoDate()).unique(),
    asalOngkirId: Joi.string().trim().allow(null),
  }).min(1).required(),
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
