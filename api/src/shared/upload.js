import multer from 'multer';
import { HttpError, validationError } from './httpError.js';

const UPLOAD_MAX_BYTES = 5_242_880;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: UPLOAD_MAX_BYTES } });

export function requireUploadedFile(req, res, next) {
  upload.single('file')(req, res, (error) => {
    if (error?.code === 'LIMIT_FILE_SIZE')
      return next(new HttpError(413, 'FILE_TOO_LARGE', 'File terlalu besar (maks 5 MB).'));
    if (error || !req.file) return next(validationError({ file: 'Periksa isian.' }));
    return next();
  });
}
