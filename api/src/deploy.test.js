import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const root = new URL('../../', import.meta.url);
function readProjectFile(path) { return readFileSync(new URL(path, root), 'utf8'); }

describe('configuration for deployment and CI', () => {
  it('runs checks and builds with a real PostgreSQL test service', () => {
    const workflow = parse(readProjectFile('.github/workflows/ci.yml'));
    const job = workflow.jobs.check;
    expect(job.services.postgres.image).toBe('postgres:16');
    expect(job.services.postgres.env.POSTGRES_DB).toBe('boja_test');
    expect(job.steps.some((step) => step.run === 'npm ci')).toBe(true);
    expect(job.steps.some((step) => step.run === 'npm run check')).toBe(true);
    expect(job.steps.some((step) => step.run === 'npm run build -w web')).toBe(true);
  });
  it('starts the API with migrations and a health check', () => {
    const deploy = parse(readProjectFile('render.yaml'));
    const service = deploy.services[0];
    expect(service.rootDir).toBe('api');
    expect(service.startCommand).toBe('npm run migrate && npm start');
    expect(service.healthCheckPath).toBe('/api/v1/health');
    const scripts = JSON.parse(readProjectFile('api/package.json')).scripts;
    expect(scripts.start).toBe('node src/server.js');
  });
  it('routes API requests before the SPA fallback', () => {
    const netlify = readProjectFile('web/netlify.toml');
    expect(netlify.indexOf('from = "/api/*"')).toBeGreaterThanOrEqual(0);
    expect(netlify.indexOf('from = "/api/*"')).toBeLessThan(netlify.indexOf('from = "/*"'));
    expect(netlify).toContain('https://GANTI-DENGAN-URL-RENDER.onrender.com/api/:splat');
  });
});
