import { Router } from 'express';
import { validationError } from '../../shared/httpError.js';
import { parsePagination, toPaginationMeta } from '../../shared/pagination.js';
import { findPesananList } from './pesanan.repo.js';
import { validateQuery, validatePesanan } from './pesanan.schema.js';
import { createPesanan, readPesanan } from './pesanan.service.js';

const CREATED_STATUS = 201;
export function pesananRoutes(db) {
  const router = Router();
  router.get('/', async (req, res) => {
    const filter = validateQuery(req.query);
    const pagination = parsePagination(req.query);
    const daftar = await findPesananList(db, filter, pagination);
    res.json({ data: daftar.rows, meta: { ...toPaginationMeta({ ...pagination, total: daftar.total }), jumlahNilai: daftar.jumlahNilai } });
  });
  router.post('/', async (req, res) => {
    const kunci = req.get('Idempotency-Key');
    if (!kunci?.trim()) throw validationError({ 'Idempotency-Key': 'Wajib diisi.' });
    const pesanan = await createPesanan(db, validatePesanan(req.body), { akunId: req.user.sub, kunci });
    res.status(CREATED_STATUS).json({ data: pesanan });
  });
  router.get('/:id', async (req, res) => res.json({ data: await readPesanan(db, req.params.id) }));
  return router;
}
