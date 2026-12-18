import { Router } from 'express';
import { requireUploadedFile } from '../../shared/upload.js';
import { stubQuery } from '../../shared/stub.js';
import { unggahQuery } from './unggah.schema.js';

export function unggahRoutes() {
  const router = Router();
  router.post('/', requireUploadedFile, stubQuery(unggahQuery));
  return router;
}
