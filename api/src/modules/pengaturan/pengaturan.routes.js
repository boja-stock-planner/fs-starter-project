import { Router } from 'express';
import { findPengaturan } from './pengaturan.repo.js';
import { validatePatch } from './pengaturan.schema.js';
import { savePengaturan } from './pengaturan.service.js';

export function pengaturanRoutes(db) {
  const router = Router();
  router.get('/', async (req, res) => res.json({ data: await findPengaturan(db) }));
  router.patch('/', async (req, res) =>
    res.json({ data: await savePengaturan(db, validatePatch(req.body), req.user.sub) }),
  );
  return router;
}
