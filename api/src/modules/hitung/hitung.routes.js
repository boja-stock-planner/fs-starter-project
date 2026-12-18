import { Router } from 'express';
import { stubBody } from '../../shared/stub.js';
import { rencanaProduksi } from './hitung.schema.js';

export function hitungRoutes() {
  const router = Router();
  router.post('/', stubBody(rencanaProduksi));
  return router;
}
