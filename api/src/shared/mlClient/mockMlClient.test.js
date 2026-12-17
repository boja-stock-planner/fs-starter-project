import { describe, expect, it } from 'vitest';
import { createMockMlClient } from './mockMlClient.js';

const client = createMockMlClient();

describe('mock ML client', () => {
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
