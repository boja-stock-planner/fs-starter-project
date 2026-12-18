import { Router } from 'express';
import { stubQuery } from '../../shared/stub.js';
import { laporanQuery } from './laporan.schema.js';

export function laporanRoutes() {
  const router = Router();
  router.get('/ringkasan', stubQuery(laporanQuery));
  router.get('/pola-pemesan', stubQuery());
  return router;
}
