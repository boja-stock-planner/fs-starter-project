import Joi from 'joi';
export const rencanaProduksi = Joi.object({
  mulai: Joi.date().iso().required(),
  sachet: Joi.array().items(Joi.object({ produkId: Joi.string().required(), qty: Joi.number().positive().required() })).required(),
  kiloan: Joi.array().items(Joi.object({ produkId: Joi.string().required(), ['kg']: Joi.number().positive().required() })).required(),
});
