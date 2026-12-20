import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../../shared/httpError.js';
import { askAi, recordFailedAi } from './ai.service.js';
import { validateBotQuestion } from './bot.schema.js';
import { readBotSummary } from './bot.service.js';

const BOT_AI_REQUEST_LIMIT = 20;
const BOT_AI_WINDOW_MS = 60000;
const MAX_LOGGED_TEXT = 500;
const BOT_PAGE = 'telegram';

function rejectedBotQuestion(req) {
  return {
    pertanyaan: String(req.body?.pertanyaan ?? '').slice(0, MAX_LOGGED_TEXT),
    halaman: BOT_PAGE,
    oleh: req.user.sub,
  };
}

export function botRoutes(db) {
  const router = Router();
  const limitBotAi = rateLimit({
    windowMs: BOT_AI_WINDOW_MS,
    limit: BOT_AI_REQUEST_LIMIT,
    handler: async (req, res, next) => {
      try {
        await recordFailedAi(db, rejectedBotQuestion(req));
        next(new HttpError(429, 'RATE_LIMITED', 'Terlalu cepat, tunggu sebentar.'));
      } catch (error) {
        next(error);
      }
    },
  });
  router.get('/ringkas', async (req, res) => {
    res.json({ data: await readBotSummary(db) });
  });
  router.post('/tanya', limitBotAi, async (req, res) => {
    let question;
    try {
      question = validateBotQuestion(req.body);
    } catch (error) {
      await recordFailedAi(db, rejectedBotQuestion(req));
      throw error;
    }
    const jawaban = await askAi(db, req.app.locals.mlClient, {
      ...question,
      halaman: BOT_PAGE,
      oleh: req.user.sub,
    });
    res.json({ data: jawaban });
  });
  return router;
}
