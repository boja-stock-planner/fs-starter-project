import Joi from 'joi';
export const laporanQuery = Joi.object({ dari: Joi.date().iso(), sampai: Joi.date().iso(), jenis: Joi.string().valid('sachet', 'kiloan'), pemesanId: Joi.string().allow('') });
