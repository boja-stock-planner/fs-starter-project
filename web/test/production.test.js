// @vitest-environment node
import { expect, it } from 'vitest';
import { build } from 'vite';

it('keeps the mock worker and component gallery out of the production build', async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  const bundle = await build({ mode: 'production', logLevel: 'silent', build: { write: false } });
  process.env.NODE_ENV = previousNodeEnv;
  const outputs = Array.isArray(bundle) ? bundle : [bundle];
  const modules = outputs.flatMap((output) => output.output.flatMap((entry) => entry.type === 'chunk' ? entry.moduleIds : []));
  expect(modules.some((name) => name.includes('/node_modules/msw/'))).toBe(false);
  expect(modules.some((name) => name.includes('/src/dev/KomponenPage.'))).toBe(false);
}, 30000);
