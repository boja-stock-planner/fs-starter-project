import { Router } from 'express';
import { stubBody } from '../../shared/stub.js';
import { pertanyaanSchema } from './ai.schema.js';

export function aiRoutes() {
  const router = Router();
  router.post('/tanya', stubBody(pertanyaanSchema));
  return router;
}
