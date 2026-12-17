import jwt from 'jsonwebtoken';
import { unauthorized } from './httpError.js';
import { findAkunById } from '../modules/auth/akun.source.js';

import { SESSION_COOKIE_NAME } from './session.js';

export function requireAuth(config) {
  return (req, res, next) => {
    try {
      const session = jwt.verify(req.cookies?.[SESSION_COOKIE_NAME], config.jwtSecret, {
        algorithms: ['HS256'],
      });
      if (session.ver !== config.sessionVersion) throw unauthorized();
      const akun = findAkunById(config, session.sub);
      if (!akun) throw unauthorized();
      req.user = { sub: akun.id, role: akun.role };
      return next();
    } catch {
      return next(unauthorized());
    }
  };
}
