import { defineConfig } from '@playwright/test';
import { parse } from 'dotenv';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const apiPort = process.env.E2E_API_PORT || '3000';
const webPort = process.env.E2E_WEB_PORT || '5173';
const rootDir = fileURLToPath(new URL('..', import.meta.url));
const demoEnv = parse(readFileSync(new URL('../api/.env.example', import.meta.url)));
const databaseUrl = process.env.E2E_DATABASE_URL || 'postgres://boja:boja@localhost:5433/boja_e2e';
if (new URL(databaseUrl).pathname !== '/boja_e2e') throw new Error('E2E_DATABASE_URL must point to boja_e2e');

export default defineConfig({
  testDir: './tests',
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: './setup.js',
  use: { baseURL: `http://127.0.0.1:${webPort}`, browserName: 'chromium' },
  webServer: [
    { command: 'npm run start -w api', cwd: rootDir, url: `http://127.0.0.1:${apiPort}/api/v1/health`, reuseExistingServer: false, env: { ...demoEnv, PORT: apiPort, DATABASE_URL: databaseUrl, ONGKIR_MODE: 'mock', ONGKIR_API_KEY: '' } },
    { command: `npm run dev -w web -- --host 127.0.0.1 --port ${webPort} --strictPort`, cwd: rootDir, url: `http://127.0.0.1:${webPort}`, reuseExistingServer: false, env: { VITE_API_PROXY: `http://127.0.0.1:${apiPort}` } },
  ],
});
