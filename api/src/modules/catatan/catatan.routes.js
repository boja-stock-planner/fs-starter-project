import { Router } from 'express';
import { validateCatatan } from './catatan.schema.js';
import { readCatatan } from './catatan.service.js';
export function catatanRoutes(db) {
  const router = Router();
  router.get('/', async (req, res) => res.json(await readCatatan(db, validateCatatan(req.query))));
  return router;
}
