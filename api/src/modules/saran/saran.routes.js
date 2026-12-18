import { Router } from 'express';
import { validationError } from '../../shared/httpError.js';
import { readSaran } from './saran.service.js';
export function saranRoutes(db) {
  const router = Router();
  router.get('/', async (req, res) => {
    if (Object.keys(req.query).length)
      throw validationError({ query: 'Periksa isian.' });
    res.json(await readSaran(db));
  });
  return router;
}
