import { createHash, timingSafeEqual } from 'node:crypto';
import { ROLE_ADMIN } from '../../shared/session.js';

const ENV_ADMIN_AKUN_ID = 'admin';

function readAkun(config) {
  return { id: ENV_ADMIN_AKUN_ID, username: config.adminUsername, role: ROLE_ADMIN, passwordHash: config.adminPasswordHash };
}

export function findAkunByUsername(config, username) {
  const akun = readAkun(config);
  const hashUsername = (text) => createHash('sha256').update(text).digest();
  return timingSafeEqual(hashUsername(username), hashUsername(akun.username)) ? akun : null;
}

export function findAkunById(config, id) {
  return id === ENV_ADMIN_AKUN_ID ? readAkun(config) : null;
}

export function getPasswordHash(config, akun) {
  return akun ? akun.passwordHash : readAkun(config).passwordHash;
}
