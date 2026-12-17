import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export default function setup() {
  const rootDir = fileURLToPath(new URL('..', import.meta.url));
  const databaseUrl = process.env.E2E_DATABASE_URL || 'postgres://boja:boja@localhost:5433/boja_e2e';
  if (new URL(databaseUrl).pathname !== '/boja_e2e') throw new Error('E2E_DATABASE_URL must point to boja_e2e');
  const options = { cwd: rootDir, env: { ...process.env, DATABASE_URL: databaseUrl }, stdio: 'inherit' };
  execFileSync('npm', ['run', 'migrate', '-w', 'api'], options);
  execFileSync('npm', ['run', 'seed:demo', '-w', 'api'], options);
}
