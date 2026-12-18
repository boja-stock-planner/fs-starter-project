import Joi from 'joi';
const MAX_PERTANYAAN_CHAR = 500;
export const pertanyaanSchema = Joi.object({ pertanyaan: Joi.string().max(MAX_PERTANYAAN_CHAR).required(), halaman: Joi.string().required() });
