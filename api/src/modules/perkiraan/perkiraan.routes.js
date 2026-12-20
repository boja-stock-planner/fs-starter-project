import { Router } from 'express';
import { refreshForecast } from '../../shared/forecastRefresh.js';
import { validateEmptyBody } from '../../shared/emptyBody.js';
import { readForecast, readProductExplanation, readProductForecast } from './perkiraan.service.js';
const ACCEPTED_STATUS = 202;
export function perkiraanRoutes(db) {
  const router = Router();
  router.get('/', async (req, res) => res.json(await readForecast(db)));
  router.post('/refresh', async (req, res) => {
    validateEmptyBody(req.body);
    res
      .status(ACCEPTED_STATUS)
      .json({
        data: {
          ...(await refreshForecast(db, req.app.locals.mlClient)),
          status: 'selesai',
        },
      });
  });
  router.get('/:id/penjelasan', async (req, res) =>
    res.json({ data: await readProductExplanation(db, req.app.locals.mlClient, req.params.id) }),
  );
  router.get('/:id', async (req, res) =>
    res.json({ data: await readProductForecast(db, req.params.id) }),
  );
  return router;
}
