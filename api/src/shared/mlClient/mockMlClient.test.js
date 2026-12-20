import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMockMlClient } from './mockMlClient.js';

const client = createMockMlClient();

describe('mock ML client', () => {
  it('includes a document title in SOP answers', async () => {
    expect((await client.askQuestion({ intent: 'cara_sop' })).sumber).toEqual(['Panduan koreksi nota']);
  });
  it('names the source data in production answers', async () => {
    expect((await client.askQuestion({ intent: 'data_produksi' })).sumber).toContain('saran-produksi');
  });
  it('classifies questions without inventing answers', async () => {
    expect((await client.classifyQuestion('Siapa presiden Indonesia?')).intent).toBe('luar');
    expect((await client.askQuestion({ intent: 'luar' })).status).toBe('ditolak');
    expect((await client.classifyQuestion('Kapan Kedai Purnama pesan lagi?')).intent).toBe('data_bisnis');
    expect((await client.classifyQuestion('resep rempah pagi berapa gram per sachet')).intent).toBe('data_resep');
    expect((await client.askQuestion({ intent: 'data_resep' })).jawaban).not.toMatch(/\d/);
  });

  it('uses the synthetic forecast without changing its results', async () => {
    const forecast = await client.requestForecast({ orders: [], horizonHari: 30 });
    expect(forecast.model).toBe('mock');
    expect(forecast.hasil).toHaveLength(14);
    expect(forecast.hasil.filter((baris) => baris.status === 'ok')).toHaveLength(13);
    expect(forecast.hasil.filter((baris) => baris.status === 'data_kurang')).toMatchObject([{ perkiraan: null }]);
  });
});

afterEach(() => vi.useRealTimers());
describe('mock scenarios', () => {
  it('exposes AE classification fields and selectable scenarios', async () => {
    const normal = await client.classifyQuestion('omzet');
    expect(normal).toMatchObject({ intent: 'data_bisnis', aksi: 'jawab', pilihan: [] });
    const ambigu = await createMockMlClient({ mlMockSkenario: 'ambigu' }).classifyQuestion('itu');
    expect(ambigu).toMatchObject({ intent: null, aksi: 'tanya_balik', pilihan: ['data_produksi', 'data_perkiraan'] });
    expect(ambigu.skor).toBeLessThan(0.6);
    expect(await createMockMlClient({ mlMockSkenario: 'resep' }).classifyQuestion('apa')).toMatchObject({ intent: 'data_resep', aksi: 'jawab', pilihan: [] });
  });

  it('simulates quota exhaustion, AI failure, and service failure', async () => {
    const quota = createMockMlClient({ mlMockSkenario: 'kuota-habis', mlTimeoutMs: 100 });
    await expect(quota.askQuestion({ intent: 'data_produksi' })).rejects.toMatchObject({ status: 429, code: 'AI_QUOTA' });
    const aiGagal = createMockMlClient({ mlMockSkenario: 'ai-gagal', mlTimeoutMs: 100 });
    expect((await aiGagal.checkHealth()).isReady).toBe(true);
    await expect(aiGagal.askQuestion({ intent: 'data_produksi' })).rejects.toMatchObject({ status: 502, code: 'AI_ERROR' });
    const mati = createMockMlClient({ mlMockSkenario: 'mati', mlTimeoutMs: 100 });
    await expect(mati.checkHealth()).rejects.toMatchObject({ status: 503, code: 'ML_UNAVAILABLE' });
  });
  it('returns templateGuard false on normal mock answers', async () => {
    expect((await client.askQuestion({ intent: 'data_produksi' })).templateGuard).toBe(false);
  });
  it('explains forecasts deterministically and obeys failure scenarios', async () => {
    const explanation = await client.explainForecast({ produkId: 'AL', nama: 'Rempah Pagi', perkiraan: 4500, tren: { arah: 'naik', persen: null, label: 'naik dari biasanya' } });
    expect(explanation).toMatchObject({ status: 'template', templateGuard: false, sumber: ['perkiraan'] });
    expect(explanation.penjelasan).toContain('Rempah Pagi');
    expect(explanation.penjelasan).toContain('4500');
    await expect(createMockMlClient({ mlMockSkenario: 'kuota-habis' }).explainForecast({ produkId: 'AL' })).rejects.toMatchObject({ status: 429, code: 'AI_QUOTA' });
    await expect(createMockMlClient({ mlMockSkenario: 'ai-gagal' }).explainForecast({ produkId: 'AL' })).rejects.toMatchObject({ status: 502, code: 'AI_ERROR' });
    await expect(createMockMlClient({ mlMockSkenario: 'mati' }).explainForecast({ produkId: 'AL' })).rejects.toMatchObject({ status: 503, code: 'ML_UNAVAILABLE' });
  });
  it('summarizes weekly insights deterministically and obeys failure scenarios', async () => {
    const insight = await client.summarizeInsights({
      mingguan: [{ minggu: '2026-12-07', produkId: 'AL', nama: 'Rempah Pagi', qty: 100 }],
    });
    expect(insight).toMatchObject({ status: 'template', templateGuard: false, sumber: ['pesanan'], temuan: [] });
    expect(insight.ringkasan).toContain('1');
    await expect(createMockMlClient({ mlMockSkenario: 'kuota-habis' }).summarizeInsights({ mingguan: [] })).rejects.toMatchObject({ status: 429, code: 'AI_QUOTA' });
    await expect(createMockMlClient({ mlMockSkenario: 'ai-gagal' }).summarizeInsights({ mingguan: [] })).rejects.toMatchObject({ status: 502, code: 'AI_ERROR' });
    await expect(createMockMlClient({ mlMockSkenario: 'mati' }).summarizeInsights({ mingguan: [] })).rejects.toMatchObject({ status: 503, code: 'ML_UNAVAILABLE' });
  });
  it('simulates a timeout without network access', async () => {
    vi.useFakeTimers();
    const lambat = createMockMlClient({ mlMockSkenario: 'lambat', mlTimeoutMs: 100 });
    const pending = lambat.askQuestion({ intent: 'data_produksi' });
    const assertion = expect(pending).rejects.toMatchObject({ status: 504, code: 'AI_TIMEOUT' });
    await vi.advanceTimersByTimeAsync(100);
    await assertion;
  });
});
