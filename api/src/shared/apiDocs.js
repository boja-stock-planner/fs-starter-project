import { readFileSync } from 'node:fs';
import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';

const specification = parse(readFileSync(new URL('../../openapi.yaml', import.meta.url), 'utf8'));

export function apiDocs() {
  const router = Router();
  router.get('/openapi.json', (req, res) => res.json(specification));
  const html = swaggerUi
    .generateHTML(specification)
    .replace('<head>', '<head><base href="/api/docs/">');
  router.get('/', (req, res) => res.type('html').send(html));
  router.use('/', swaggerUi.serve, swaggerUi.setup(specification));
  return router;
}
