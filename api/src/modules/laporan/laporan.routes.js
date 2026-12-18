import { Router } from 'express';
import { validateLaporan } from './laporan.schema.js';
import { readSummary, readPatterns } from './laporan.service.js';
export function laporanRoutes(db) {
  const router = Router();
  router.get('/ringkasan', async (req, res) =>
    res.json({ data: await readSummary(db, validateLaporan(req.query)) }),
  );
  router.get('/pola-pemesan', async (req, res) => {
    validateLaporan(req.query);
    res.json({ data: await readPatterns(db) });
  });
  return router;
}
