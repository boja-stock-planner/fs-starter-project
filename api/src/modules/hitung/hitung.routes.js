import { Router } from 'express';
import { validateHitung } from './hitung.schema.js';
import { calculatePlan } from './hitung.service.js';
export function hitungRoutes(db) {
  const router = Router();
  router.post('/', async (req, res) =>
    res.json({ data: await calculatePlan(db, validateHitung(req.body)) }),
  );
  return router;
}
