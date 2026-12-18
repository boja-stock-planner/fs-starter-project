import { mlTimeout } from '../../shared/mlClient/mlErrors.js';
import { findAiContext, insertAiHistory } from './ai.repo.js';
import { ensureGrounded } from './ai.rules.js';
async function askGrounded(db, mlClient, { request, classification }) {
  const konteks = await findAiContext(db, classification.intent);
  const answer = await mlClient.askQuestion({
    pertanyaan: request.pertanyaan,
    halaman: request.halaman,
    intent: classification.intent,
    konteks,
  });
  return ensureGrounded(answer, konteks, request.pertanyaan);
}
export async function recordFailedAi(
  db,
  request,
  { mulai = Date.now(), classification } = {},
) {
  return insertAiHistory(db, {
    ...request,
    intent: classification?.intent,
    skor: classification?.skor,
    status: 'gagal',
    latensiMs: Date.now() - mulai,
  });
}
export async function askAi(db, mlClient, request) {
  const mulai = Date.now();
  let classification, answer;
  try {
    classification = await mlClient.classifyQuestion(request.pertanyaan);
    answer = await askGrounded(db, mlClient, { request, classification });
  } catch (error) {
    await recordFailedAi(db, request, { mulai, classification });
    if (error.code === 'ML_TIMEOUT') throw mlTimeout(true);
    throw error;
  }
  const entry = {
    ...request,
    ...answer,
    intent: classification.intent,
    skor: classification.skor,
    latensiMs: Date.now() - mulai,
  };
  const id = await insertAiHistory(db, entry);
  return {
    id,
    intent: entry.intent,
    skor: entry.skor,
    status: entry.status,
    jawaban: entry.jawaban,
    sumber: entry.sumber,
    latensiMs: entry.latensiMs,
  };
}
