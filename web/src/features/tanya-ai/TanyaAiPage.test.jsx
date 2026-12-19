import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { TanyaAiPanel } from './TanyaAiPanel.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
it('sends the original question with the selected intent', async () => {
  const requests = [];
  server.use(http.post('/api/v1/ai/tanya', async ({ request }) => {
    const body = await request.json();
    requests.push(body);
    return HttpResponse.json({ data: body.intent
      ? { intent: body.intent, status: 'template', jawaban: 'Jawaban', sumber: [] }
      : { intent: null, status: 'tanya_balik', jawaban: 'Maksudnya?', pilihan: ['data_produksi', 'data_perkiraan'], sumber: [] } });
  }));
  render(<MemoryRouter><AppProviders><TanyaAiPanel /></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Tanya AI' }), { target: { value: 'Bagaimana itu?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Perkiraan pesanan' }));
  expect(await screen.findByText('Jawaban')).toBeInTheDocument();
  expect(requests).toHaveLength(2);
  expect(requests[1]).toMatchObject({ pertanyaan: 'Bagaimana itu?', intent: 'data_perkiraan' });
});
it.each([
  [
    429,
    'AI_QUOTA',
    'Tanya AI sedang tidak bisa menjawab. Kuota hari ini habis. Angka di aplikasi tetap bisa dipakai.',
  ],
  [504, 'AI_TIMEOUT', 'Jawaban terlalu lama, coba lagi.'],
])('shows an error card and retry for %s', async (status, code, message) => {
  server.use(
    http.post('/api/v1/ai/tanya', () =>
      HttpResponse.json({ error: { code, message } }, { status }),
    ),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <TanyaAiPanel />
      </AppProviders>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Tanya AI' }), {
    target: { value: 'Berapa bahan produksi?' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));
  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument();
});
