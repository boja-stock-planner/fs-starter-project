import Joi from 'joi';
const MIN_FIELDS_WITH_REASON = 2;

export const produkQuery = Joi.object({ jenis: Joi.string().valid('sachet', 'kiloan') });
export const produkBaru = Joi.object({ id: Joi.string().required(), nama: Joi.string().required(), jenis: Joi.string().valid('sachet', 'kiloan').required(), harga: Joi.number().min(0).required() });
export const produkPerubahan = Joi.object({ nama: Joi.string(), harga: Joi.number().min(0), aktif: Joi.boolean(), alasan: Joi.string().required() }).min(MIN_FIELDS_WITH_REASON);
export const resepPerubahan = Joi.object({ bahan: Joi.array().items(Joi.object({ bahanId: Joi.string(), nama: Joi.string(), cara: Joi.string(), jumlah: Joi.number().positive().required() }).or('bahanId', 'nama')).required(), alasan: Joi.string().required() });
