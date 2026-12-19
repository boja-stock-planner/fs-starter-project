import { Router } from 'express';
import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';

const MAX_CARI_CHAR = 100;
const searchSchema = Joi.object({ cari: Joi.string().trim().max(MAX_CARI_CHAR).required() });
export function ongkirRoutes() {
  const router = Router();
  router.get('/tujuan', async (req, res) => {
    const { value, error } = searchSchema.validate(req.query);
    if (error) throw validationError({ cari: 'Periksa isian.' });
    res.json({ data: await req.app.locals.ongkirClient.searchTujuan(value.cari) });
  });
  return router;
}
