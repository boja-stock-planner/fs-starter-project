import Joi from 'joi';
export const riwayatQuery = Joi.object({});
export const unggahQuery = Joi.object({ mode: Joi.string().valid('pratinjau', 'simpan') });
