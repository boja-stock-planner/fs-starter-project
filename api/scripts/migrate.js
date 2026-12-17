import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import { runner } from 'node-pg-migrate';

await runner({
  databaseUrl: process.env.DATABASE_URL,
  dir: fileURLToPath(new URL('../migrations', import.meta.url)),
  migrationsTable: 'pgmigrations',
  ignorePattern: '.*\\.test\\.js',
  direction: process.argv[2] || 'up',
  count: process.argv[2] === 'down' ? Infinity : undefined,
});
