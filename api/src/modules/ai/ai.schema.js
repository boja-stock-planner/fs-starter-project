import Joi from 'joi';
import { validationError } from '../../shared/httpError.js';
const MAX_PERTANYAAN_CHAR = 500;
const INTENTS = ['data_produksi', 'data_perkiraan', 'data_bisnis', 'cara_sop', 'data_resep', 'luar'];
const schema = Joi.object({
  pertanyaan: Joi.string().trim().max(MAX_PERTANYAAN_CHAR).required(),
  halaman: Joi.string().trim().required(),
  intent: Joi.string().valid(...INTENTS),
});
const proposalSchema = Joi.object({
  jenis: Joi.string().valid('hitung_produksi').required(),
  produkId: Joi.string().trim().min(1).required(),
  jumlah: Joi.number().positive().required(),
  unit: Joi.string().valid('pcs', 'kg').required(),
});
export function validateQuestion(body) {
  const { value, error } = schema.validate(body, { convert: false });
  if (error)
    throw validationError({ pertanyaan: 'Pertanyaan 1–500 karakter.' });
  return value;
}
export function validateProductionProposal(proposal) {
  if (!proposal) return null;
  const { value, error } = proposalSchema.validate(proposal, { convert: false });
  if (error) return null;
  if (value.unit === 'pcs' && !Number.isInteger(value.jumlah)) return null;
  return value;
}
