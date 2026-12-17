import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { findAkunByUsername, getPasswordHash } from './akun.source.js';

export const BCRYPT_COST = 12;
export { SESSION_COOKIE_NAME } from '../../shared/session.js';

export async function verifyCredentials(config, credentials) {
  const akun = findAkunByUsername(config, credentials.username);
  const passwordHash = getPasswordHash(config, akun);
  const isPasswordValid = await bcrypt.compare(credentials.password, passwordHash);
  return isPasswordValid ? akun : null;
}

export function createSession(config, akun) {
  return jwt.sign({ ver: config.sessionVersion }, config.jwtSecret, {
    subject: akun.id,
    expiresIn: `${config.sessionTtlDays}d`,
    algorithm: 'HS256',
  });
}
