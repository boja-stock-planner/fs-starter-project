import { Router } from 'express';
import { validationError } from '../../shared/httpError.js';
import { validateBulan, validatePerubahan, validateProduksi } from './produksi.schema.js';
import { findProduksiBulan } from './produksi.repo.js';
import { changeProduksi, createProduksi } from './produksi.service.js';

const CREATED_STATUS = 201;
export function produksiRoutes(db) {
  const router = Router();
  router.get('/', async (req, res) => res.json({ data: await findProduksiBulan(db, validateBulan(req.query).bulan) }));
  router.post('/', async (req, res) => {
    const kunci = req.get('Idempotency-Key');
    if (!kunci?.trim()) throw validationError({ 'Idempotency-Key': 'Wajib diisi.' });
    res.status(CREATED_STATUS).json({ data: await createProduksi(db, validateProduksi(req.body), { akunId: req.user.sub, kunci }) });
  });
  router.patch('/:id', async (req, res) => res.json(await changeProduksi(db, { id: req.params.id, request: validatePerubahan(req.body), oleh: req.user.sub })));
  return router;
}
