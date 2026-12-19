import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../../shared/httpError.js';
import { requireAuth } from '../../shared/requireAuth.js';
import { validateEmptyBody } from '../../shared/emptyBody.js';
import { validateLogin } from './auth.schema.js';
import { findAkunById } from './akun.source.js';
import { createSession, SESSION_COOKIE_NAME, verifyCredentials } from './auth.service.js';

const LOGIN_MAX_FAILURES = 5;
const MINUTE_MS = 60000;
const DAY_MS = 86400000;
const LOGIN_WINDOW_MINUTES = 15;
const LOGIN_WINDOW_MS = LOGIN_WINDOW_MINUTES * MINUTE_MS;

export function authRoutes(config) {
  const router = Router();
  const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: config.isProduction, path: '/' };
  const limitLogin = rateLimit({
    windowMs: LOGIN_WINDOW_MS,
    limit: LOGIN_MAX_FAILURES,
    skipSuccessfulRequests: true,
    handler: (req, res, next) =>
      next(
        new HttpError(429, 'LOGIN_LOCKED', 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.'),
      ),
  });
  router.post('/masuk', limitLogin, async (req, res) => {
    const credentials = validateLogin(req.body);
    const akun = await verifyCredentials(config, credentials);
    if (!akun)
      throw new HttpError(401, 'UNAUTHORIZED', 'Username atau sandi salah.');
    res.cookie(SESSION_COOKIE_NAME, createSession(config, akun), {
      ...cookieOptions,
      maxAge: config.sessionTtlDays * DAY_MS,
    });
    res.json({ data: { id: akun.id, username: akun.username, role: akun.role } });
  });
  router.post('/keluar', (req, res) => {
    validateEmptyBody(req.body);
    res.clearCookie(SESSION_COOKIE_NAME, cookieOptions).status(204).end();
  });
  router.get('/saya', requireAuth(config), (req, res) => {
    const akun = findAkunById(config, req.user.sub);
    res.json({ data: { id: akun.id, username: akun.username, role: akun.role } });
  });
  return router;
}
