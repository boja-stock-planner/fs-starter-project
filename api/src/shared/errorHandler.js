import { HttpError, validationError } from './httpError.js';

function logServerError(error, req) {
  if (error.status >= 500 || !(error instanceof HttpError))
    req.logger?.logError('request_failed', error, { requestId: req.requestId, method: req.method, path: req.path });
}

export function errorHandler(error, req, res, next) { // eslint-disable-line max-params -- Express mengenali middleware error dari empat parameter.
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed')
    return errorHandler(validationError({ body: 'Format JSON tidak valid.' }), req, res, next);
  if (error.type === 'entity.too.large')
    return res
      .status(413)
      .json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Data terlalu besar.' } });
  logServerError(error, req);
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
