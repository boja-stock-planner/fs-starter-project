import { Router } from 'express';
import { validationError } from '../../shared/httpError.js';
import { createNotaWorkbook } from '../../shared/notaSpreadsheet.js';
import { parsePagination, toPaginationMeta } from '../../shared/pagination.js';
import { findExportPesanan, findPesananList, findRingkasanPesanan } from './pesanan.repo.js';
import { updateResi, readTracking } from './resi.service.js';
import { validateResi, validateQuery, validatePesanan, validateKoreksi, validateBatal, validateKirim, validatePembayaran, validateSaran } from './pesanan.schema.js';
import { createPesanan, readPesanan, correctPesanan, cancelNota, sendPesanan, addPembayaran, readSaranPesanan } from './pesanan.service.js';

const CREATED_STATUS = 201;
export function pesananRoutes(db) {
  const router = Router();
  router.get('/', async (req, res) => {
    const filter = validateQuery(req.query);
    const pagination = parsePagination(req.query);
    const daftar = await findPesananList(db, filter, pagination);
    res.json({ data: daftar.rows, meta: { ...toPaginationMeta({ ...pagination, total: daftar.total }), jumlahNilai: daftar.jumlahNilai } });
  });
  router.get('/export.xlsx', async (req, res) => {
    const nota = await findExportPesanan(db, validateQuery(req.query));
    res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').attachment('pesanan.xlsx').send(createNotaWorkbook(nota));
  });
  router.get('/ringkasan', async (_req, res) => res.json({ data: await findRingkasanPesanan(db) }));
  router.get('/saran', async (req, res) => res.json({ data: await readSaranPesanan(db, validateSaran(req.query).pemesanId) }));
  router.post('/', async (req, res) => {
    const kunci = req.get('Idempotency-Key');
    if (!kunci?.trim()) throw validationError({ 'Idempotency-Key': 'Wajib diisi.' });
    const pesanan = await createPesanan(db, validatePesanan(req.body), { akunId: req.user.sub, kunci });
    res.status(CREATED_STATUS).json({ data: pesanan });
  });
  router.patch('/:id', async (req, res) => res.json(await correctPesanan(db, { id: req.params.id, request: validateKoreksi(req.body), oleh: req.user.sub })));
  router.post('/:id/batal', async (req, res) => res.json(await cancelNota(db, { id: req.params.id, alasan: validateBatal(req.body).alasan, oleh: req.user.sub })));
  router.post('/:id/kirim', async (req, res) => { validateKirim(req.body); res.json({ data: await sendPesanan(db, req.params.id) }); });
  router.post('/:id/resi', async (req, res) => res.json({ data: await updateResi(db, req.params.id, validateResi(req.body)) }));
  router.get('/:id/lacak', async (req, res) => res.json({ data: await readTracking(db, req.app.locals.ongkirClient, req.params.id) }));
  router.post('/:id/pembayaran', async (req, res) => {
    const kunci = req.get('Idempotency-Key')?.trim() || null;
    const identitas = kunci ? { akunId: req.user.sub, kunci } : null;
    const pembayaran = await addPembayaran(db, { id: req.params.id, request: validatePembayaran(req.body), identitas });
    res.status(CREATED_STATUS).json({ data: pembayaran });
  });
  router.get('/:id', async (req, res) => res.json({ data: await readPesanan(db, req.params.id) }));
  return router;
}
