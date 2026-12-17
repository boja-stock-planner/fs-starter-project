import jwt from 'jsonwebtoken';
import { unauthorized } from './httpError.js';

import { SESSION_COOKIE_NAME } from './session.js';

export function requireAuth(config) {
  return (req, res, next) => {
    try {
      const session = jwt.verify(req.cookies?.[SESSION_COOKIE_NAME], config.jwtSecret, {
        algorithms: ['HS256'],
      });
      if (session.ver !== config.sessionVersion || session.sub !== config.adminUsername)
        throw unauthorized();
      req.user = { sub: session.sub };
      return next();
    } catch {
      return next(unauthorized());
    }
  };
}
