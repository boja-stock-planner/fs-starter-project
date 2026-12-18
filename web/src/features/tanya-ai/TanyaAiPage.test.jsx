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
