import { Router } from 'express';
import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';
import { calculateOrderWeight, readShippingRates } from './ongkir.service.js';

const MAX_CARI_CHAR = 100;
const searchSchema = Joi.object({ cari: Joi.string().trim().max(MAX_CARI_CHAR).required() });
const weightSchema = Joi.object({ baris: Joi.array().items(Joi.object({ produkId: Joi.string().required(), qty: Joi.number().positive().required() })).unique('produkId').min(1).required() });
const rateSchema = Joi.object({ pemesanId: Joi.string().guid().required(), beratGram: Joi.number().integer().positive().required() });
function validate(schema, input) {
  const { value, error } = schema.validate(input);
  if (error) throw validationError({ query: 'Periksa isian.' });
  return value;
}
export function ongkirRoutes(db) {
  const router = Router();
  router.get('/tujuan', async (req, res) => {
    const { value, error } = searchSchema.validate(req.query);
    if (error) throw validationError({ cari: 'Periksa isian.' });
    res.json({ data: await req.app.locals.ongkirClient.searchTujuan(value.cari) });
  });
  router.post('/berat', async (req, res) => {
    const { baris } = validate(weightSchema, req.body);
    res.json({ data: await calculateOrderWeight(db, baris) });
  });
  router.get('/', async (req, res) => res.json({ data: await readShippingRates(db, req.app.locals.ongkirClient, validate(rateSchema, req.query)) }));
  return router;
}
