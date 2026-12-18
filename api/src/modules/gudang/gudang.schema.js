import Joi from 'joi';
export const hitungRak = Joi.object({ baris: Joi.array().items(Joi.object({ produkId: Joi.string().required(), hitungan: Joi.number().min(0).required(), alasan: Joi.string() })).min(1).required() });
