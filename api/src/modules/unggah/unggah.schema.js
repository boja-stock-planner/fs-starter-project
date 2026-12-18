import Joi from 'joi';
export const unggahQuery = Joi.object({ mode: Joi.string().valid('pratinjau', 'simpan') });
