import { Router } from 'express';
import { validateEmptyBody } from '../../shared/emptyBody.js';
import { validationError } from '../../shared/httpError.js';
import { validateBulan, validatePerubahan, validateProduksi, validateSelesai, validateAlasan, validateCatatan } from './produksi.schema.js';
import { findProduksiBulan } from './produksi.repo.js';
import { changeProduksi, createProduksi, startProduksi, completeProduksi, cancelProduksi, addCatatanProduksi } from './produksi.service.js';

const CREATED_STATUS = 201;
export function produksiRoutes(db, readKalender) {
  const router = Router();
  router.get('/', async (req, res) => res.json({ data: await findProduksiBulan(db, validateBulan(req.query).bulan) }));
  router.get('/kalender', async (req, res) => res.json({ data: await readKalender(db, validateBulan(req.query).bulan) }));
  router.post('/', async (req, res) => {
    const kunci = req.get('Idempotency-Key')?.trim();
    if (!kunci) throw validationError({ 'Idempotency-Key': 'Wajib diisi.' });
    res.status(CREATED_STATUS).json({ data: await createProduksi(db, validateProduksi(req.body), { akunId: req.user.sub, kunci }) });
  });
  router.post('/:id/mulai', async (req, res) => { validateEmptyBody(req.body); res.json({ data: await startProduksi(db, req.params.id) }); });
  router.post('/:id/selesai', async (req, res) => res.json({ data: await completeProduksi(db, { id: req.params.id, jadi: validateSelesai(req.body).jadi, oleh: req.user.sub }) }));
  router.post('/:id/batal', async (req, res) => res.json({ data: await cancelProduksi(db, { id: req.params.id, alasan: validateAlasan(req.body).alasan, oleh: req.user.sub }) }));
  router.post('/:id/catatan', async (req, res) => res.status(CREATED_STATUS).json({ data: await addCatatanProduksi(db, { id: req.params.id, teks: validateCatatan(req.body).teks, oleh: req.user.sub }) }));
  router.patch('/:id', async (req, res) => res.json(await changeProduksi(db, { id: req.params.id, request: validatePerubahan(req.body), oleh: req.user.sub })));
  return router;
}
