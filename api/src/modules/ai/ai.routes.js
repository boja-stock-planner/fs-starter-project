import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../../shared/httpError.js';
import { validateQuestion } from './ai.schema.js';
import { askAi, recordFailedAi } from './ai.service.js';
import { parsePagination, toPaginationMeta } from '../../shared/pagination.js';
import { findAiHistory } from './ai.repo.js';
const AI_REQUEST_LIMIT = 20;
const AI_WINDOW_MS = 60000;
const MAX_LOGGED_TEXT = 500;
function rejectedQuestion(req) {
  return {
    pertanyaan: String(req.body?.pertanyaan ?? '').slice(0, MAX_LOGGED_TEXT),
    halaman: String(req.body?.halaman ?? '').slice(0, MAX_LOGGED_TEXT),
    oleh: req.user.sub,
  };
}
export function aiRoutes(db) {
  const router = Router();
  const limitAi = rateLimit({
    windowMs: AI_WINDOW_MS,
    limit: AI_REQUEST_LIMIT,
    handler: async (req, res, next) => {
      try {
        await recordFailedAi(db, rejectedQuestion(req));
        next(
          new HttpError(429, 'RATE_LIMITED', 'Terlalu cepat, tunggu sebentar.'),
        );
      } catch (error) {
        next(error);
      }
    },
  });
  router.get('/riwayat', async (req, res) => {
    const pagination = parsePagination(req.query);
    const history = await findAiHistory(db, pagination);
    res.json({ data: history.rows, meta: toPaginationMeta({ ...pagination, total: history.total }) });
  });
  router.post('/tanya', limitAi, async (req, res) => {
    let question;
    try {
      question = validateQuestion(req.body);
    } catch (error) {
      await recordFailedAi(db, rejectedQuestion(req));
      throw error;
    }
    res.json({
      data: await askAi(db, req.app.locals.mlClient, {
        ...question,
        oleh: req.user.sub,
      }),
    });
  });
  return router;
}
