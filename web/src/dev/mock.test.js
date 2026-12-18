import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { setupServer } from 'msw/node';
import { mockHandlers } from './mockHandlers.js';

const server = setupServer(...mockHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it('serves example login, settings, forecast and AI responses', async () => {
  const session = await fetch(`${window.location.origin}/api/v1/auth/saya`);
  expect((await session.json()).data.username).toBe('admin');
  const pengaturan = await fetch(`${window.location.origin}/api/v1/pengaturan`);
  expect((await pengaturan.json()).data.gilingKgPerHari).toBe(30);
  const forecast = await fetch(`${window.location.origin}/api/v1/perkiraan`);
  expect((await forecast.json()).data.produk[0].produkId).toBe('AL');
  const answer = await fetch(`${window.location.origin}/api/v1/ai/tanya`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pertanyaan: 'Kenapa?', halaman: 'beranda' }) });
  expect((await answer.json()).data.status).toBe('ok');
});
