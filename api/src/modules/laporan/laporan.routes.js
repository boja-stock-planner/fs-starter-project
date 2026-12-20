import { Router } from 'express';
import { validateLaporan } from './laporan.schema.js';
import { readSummary, readPatterns, readTopProducts, readProductionRhythm, readInsight } from './laporan.service.js';
export function laporanRoutes(db) {
  const router = Router();
  router.get('/ringkasan', async (req, res) =>
    res.json({ data: await readSummary(db, validateLaporan(req.query)) }),
  );
  router.get('/produk-teratas', async (req, res) => res.json({ data: await readTopProducts(db, validateLaporan(req.query)) }));
  router.get('/ritme-produksi', async (req, res) => res.json({ data: await readProductionRhythm(db, validateLaporan(req.query)) }));
  router.get('/pola-pemesan', async (req, res) => {
    validateLaporan(req.query);
    res.json({ data: await readPatterns(db) });
  });
  router.get('/insight', async (req, res) =>
    res.json({ data: await readInsight(db, req.app.locals.mlClient, validateLaporan(req.query)) }),
  );
  return router;
}
