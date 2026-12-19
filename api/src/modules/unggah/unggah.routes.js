import { Router } from 'express';
import { requireUploadedFile } from '../../shared/upload.js';
import { validateEmptyBody } from '../../shared/emptyBody.js';
import { HttpError, validationError } from '../../shared/httpError.js';
import { InvalidUnggahanError } from './unggah.errors.js';
import { unggahQuery, riwayatQuery } from './unggah.schema.js';
import { importUnggahan } from './unggah.service.js';
import { findUnggahan } from './unggah.repo.js';
const CREATED_STATUS = 201;
const INVALID_UPLOAD_STATUS = 422;
export function unggahRoutes(db) {
  const router = Router();
  router.get('/', async (req, res) => {
    if (riwayatQuery.validate(req.query).error) throw validationError({ query: 'Periksa isian.' });
    res.json({ data: await findUnggahan(db) });
  });
  router.post('/', requireUploadedFile, async (req, res) => {
    validateEmptyBody(req.body);
    const { value, error } = unggahQuery.validate(req.query);
    if (error) throw validationError({ query: 'Periksa isian.' });
    try {
      res.status(CREATED_STATUS).json({
        data: await importUnggahan(db, {
          file: req.file,
          mode: value.mode || 'simpan',
          mlClient: req.app.locals.mlClient,
          logger: req.logger,
        }),
      });
    } catch (error) {
      if (error instanceof InvalidUnggahanError)
        throw Object.assign(new HttpError(INVALID_UPLOAD_STATUS, 'UPLOAD_INVALID', error.message), {
          detail: error.detail,
        });
      throw error;
    }
  });
  return router;
}
