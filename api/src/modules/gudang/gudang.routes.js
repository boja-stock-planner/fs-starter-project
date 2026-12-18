import { Router } from 'express';
import { stubBody, stubQuery } from '../../shared/stub.js';
import { hitungRak } from './gudang.schema.js';

export function gudangRoutes() {
  const router = Router();
  router.get('/', stubQuery());
  router.post('/hitung-rak', stubBody(hitungRak));
  return router;
}
