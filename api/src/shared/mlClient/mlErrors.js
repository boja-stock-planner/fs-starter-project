import { HttpError } from '../httpError.js';

const BAD_GATEWAY = 502;
const SERVICE_UNAVAILABLE = 503;
const GATEWAY_TIMEOUT = 504;
const UNPROCESSABLE_ENTITY = 422;

export function mlUnavailable() {
  return new HttpError(SERVICE_UNAVAILABLE, 'ML_UNAVAILABLE', 'Server perkiraan sedang menyala, coba 1 menit lagi.');
}

export function mlAiError() {
  return new HttpError(BAD_GATEWAY, 'AI_ERROR', 'Layanan AI sedang gagal menjawab, coba lagi.');
}

export function mlTimeout(isAsk) {
  if (isAsk) return new HttpError(GATEWAY_TIMEOUT, 'AI_TIMEOUT', 'Jawaban terlalu lama, coba lagi.');
  return new HttpError(GATEWAY_TIMEOUT, 'ML_TIMEOUT', 'Jawaban terlalu lama.');
}

export function mlResponseError(status, code) {
  if (status === 429 && code === 'AI_QUOTA') {
    return new HttpError(429, 'AI_QUOTA', 'Tanya AI sedang tidak bisa menjawab. Kuota hari ini habis. Angka di aplikasi tetap bisa dipakai.');
  }
  if (status === BAD_GATEWAY && code === 'AI_ERROR') return mlAiError();
  if (status === GATEWAY_TIMEOUT && code === 'AI_TIMEOUT') return mlTimeout(true);
  if (status === UNPROCESSABLE_ENTITY) return new HttpError(500, 'INTERNAL', 'Ada kesalahan di server. Data tidak berubah.');
  return mlUnavailable();
}
