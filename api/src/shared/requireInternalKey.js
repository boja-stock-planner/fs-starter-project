import { createHash, timingSafeEqual } from 'node:crypto';
import { HttpError, unauthorized } from './httpError.js';

const FORBIDDEN = 403;
const CHAT_ID = /^-?[0-9]{1,20}$/;
function hasValidKey(config, supplied) {
  if (!config.botInternalKey || !supplied) return false;
  const digest = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(config.botInternalKey), digest(supplied));
}
export function requireInternalKey(config) {
  return (req, res, next) => {
    const key = req.get('X-Bot-Key');
    if (!key) return next();
    const chatId = req.get('X-Telegram-Chat-Id');
    if (!hasValidKey(config, key) || !CHAT_ID.test(chatId ?? '')) return next(unauthorized());
    req.user = { sub: `telegram:${chatId}`, role: 'bot' };
    return next();
  };
}
export function requireRole(req, res, next) {
  if (req.user?.role === 'bot') return next(new HttpError(FORBIDDEN, 'FORBIDDEN', 'Bot tidak boleh mengubah data.'));
  return next();
}
export function blockBotWrites(config) {
  return (req, res, next) => {
    if (req.user || ['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (!hasValidKey(config, req.get('X-Bot-Key'))) return next();
    req.user = { role: 'bot' };
    return requireRole(req, res, next);
  };
}
