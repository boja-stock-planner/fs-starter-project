import { Router } from 'express';
import { findCounts } from './gudang.repo.js';
import { validateCount } from './gudang.schema.js';
import { readStock, saveCount } from './gudang.service.js';
const CREATED_STATUS = 201;
export function gudangRoutes(db) {
  const router = Router();
  router.get('/', async (req, res) => res.json({ data: await readStock(db) }));
  router.get('/hitung-rak', async (req, res) =>
    res.json({ data: await findCounts(db) }),
  );
  router.post('/hitung-rak', async (req, res) =>
    res.status(CREATED_STATUS).json({
      data: await saveCount(db, validateCount(req.body).baris, req.user.sub),
    }),
  );
  return router;
}
