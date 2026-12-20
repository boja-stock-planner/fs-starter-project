import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';

const MAX_PERTANYAAN_CHAR = 500;
const INTENTS = ['data_produksi', 'data_perkiraan', 'data_bisnis', 'cara_sop', 'data_resep', 'luar'];
const botQuestionSchema = Joi.object({
  pertanyaan: Joi.string().trim().min(1).max(MAX_PERTANYAAN_CHAR).required(),
  intent: Joi.string().valid(...INTENTS),
});

export function validateBotQuestion(body) {
  const { value, error } = botQuestionSchema.validate(body, { convert: false });
  if (error) throw validationError({ pertanyaan: 'Pertanyaan 1–500 karakter.' });
  return value;
}
