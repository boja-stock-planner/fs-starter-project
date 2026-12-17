import { fileURLToPath } from 'node:url';
import { runner } from 'node-pg-migrate';
import { createPool } from '../src/shared/db.js';
import { loadTestDatabaseUrl } from '../src/config.js';

const migrationsDir = fileURLToPath(new URL('../migrations', import.meta.url));

export async function resetTestDatabase() {
  const databaseUrl = loadTestDatabaseUrl();
  const options = {
    databaseUrl,
    dir: migrationsDir,
    migrationsTable: 'pgmigrations',
    ignorePattern: '.*\\.test\\.js',
    log: () => {},
  };
  await runner({ ...options, direction: 'down', count: Infinity });
  await runner({ ...options, direction: 'up' });
  return createPool(databaseUrl);
}
