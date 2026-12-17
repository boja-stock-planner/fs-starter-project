export class HttpError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    Object.assign(this, extra);
  }
}

export const notFound = (message) => new HttpError(404, 'NOT_FOUND', message);
export const validationError = (fields) =>
  new HttpError(400, 'VALIDATION_ERROR', 'Periksa isian.', { fields });
export const unauthorized = () =>
  new HttpError(401, 'UNAUTHORIZED', 'Sesi berakhir, silakan masuk lagi.');
export const conflict = (message, detail) => new HttpError(409, 'CONFLICT', message, { detail });
