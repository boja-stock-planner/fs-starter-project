import { createHash, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

export const BCRYPT_COST = 12;
export { SESSION_COOKIE_NAME } from '../../shared/session.js';

export async function verifyCredentials(config, credentials) {
  const hashUsername = (username) => createHash('sha256').update(username).digest();
  const isUsernameValid = timingSafeEqual(
    hashUsername(credentials.username),
    hashUsername(config.adminUsername),
  );
  const isPasswordValid = await bcrypt.compare(credentials.password, config.adminPasswordHash);
  return isUsernameValid && isPasswordValid;
}

export function createSession(config, username) {
  return jwt.sign({ ver: config.sessionVersion }, config.jwtSecret, {
    subject: username,
    expiresIn: `${config.sessionTtlDays}d`,
    algorithm: 'HS256',
  });
}
