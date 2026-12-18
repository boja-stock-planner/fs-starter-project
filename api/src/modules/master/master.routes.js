import { Router } from 'express';
import { stubBody, stubQuery } from '../../shared/stub.js';
import { produkBaru, produkPerubahan, produkQuery, resepPerubahan } from './master.schema.js';

export function masterRoutes() {
  const router = Router();
  router.get('/produk', stubQuery(produkQuery));
  router.post('/produk', stubBody(produkBaru));
  router.patch('/produk/:id', stubBody(produkPerubahan));
  router.get('/pemesan', stubQuery());
  router.get('/produk/:id/resep', stubQuery());
  router.put('/produk/:id/resep', stubBody(resepPerubahan));
  return router;
}
