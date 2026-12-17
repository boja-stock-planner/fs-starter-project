export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;

  }
}

export const notFound = (message) => new HttpError(404, 'NOT_FOUND', message);
export const validationError = (fields) =>
  Object.assign(new HttpError(400, 'VALIDATION_ERROR', 'Periksa isian.'), { fields });
export const unauthorized = () =>
  new HttpError(401, 'UNAUTHORIZED', 'Sesi berakhir, silakan masuk lagi.');
export const conflict = (message, detail) => Object.assign(new HttpError(409, 'CONFLICT', message), { detail });
