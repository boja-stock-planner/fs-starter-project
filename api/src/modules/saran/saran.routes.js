import { Router } from 'express';
import { stubQuery } from '../../shared/stub.js';

export function saranRoutes() {
  const router = Router();
  router.get('/', stubQuery());
  return router;
}
