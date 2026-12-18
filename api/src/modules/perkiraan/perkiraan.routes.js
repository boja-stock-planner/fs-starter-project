import { Router } from 'express';
import { stubQuery } from '../../shared/stub.js';

export function perkiraanRoutes() {
  const router = Router();
  router.get('/', stubQuery());
  router.get('/:id', stubQuery());
  router.post('/refresh', stubQuery());
  return router;
}
