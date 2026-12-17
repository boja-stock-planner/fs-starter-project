import { Router } from 'express';

export function healthRoutes(config) {
  const router = Router();
  router.get('/', (req, res) => res.json({ data: { status: 'ok', demoMode: config.demoMode, mlMode: config.mlMode } }));
  return router;
}
