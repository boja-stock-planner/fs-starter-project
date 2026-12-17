import { HttpError, validationError } from './httpError.js';

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed')
    error = validationError({ body: 'Format JSON tidak valid.' });
  if (error.type === 'entity.too.large')
    return res
      .status(413)
      .json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Data terlalu besar.' } });
  if (error instanceof HttpError) {
    const { code, message, fields, detail } = error;
    return res
      .status(error.status)
      .json({ error: { code, message, ...(fields && { fields }), ...(detail && { detail }) } });
  }
  return res
    .status(500)
    .json({
      error: {
        code: 'INTERNAL',
        message: 'Ada kesalahan di server. Data tidak berubah.',
        detail: { requestId: req.requestId },
      },
    });
}
