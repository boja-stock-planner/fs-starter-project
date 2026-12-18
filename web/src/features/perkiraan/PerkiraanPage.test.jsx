import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { PerkiraanPage } from './PerkiraanPage.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
it('shows an existing mock forecast even when refresh fails', async () => {
  server.use(
    http.get('/api/v1/perkiraan', () =>
      HttpResponse.json({
        data: {
          run: { id: '1', model: 'mock', dataSampai: '2026-11-30' },
          total: { perkiraan: 100, bawah: 80, atas: 120 },
          produk: [
            {
              produkId: 'AL',
              nama: 'Rempah Pagi',
              perkiraan: 100,
              bawah: 80,
              atas: 120,
              mae: 10,
              status: 'ok',
            },
          ],
        },
        meta: { basi: false },
      }),
    ),
    http.post('/api/v1/perkiraan/refresh', () =>
      HttpResponse.json(
        {
          error: {
            code: 'ML_UNAVAILABLE',
            message: 'Server perkiraan sedang menyala, coba 1 menit lagi.',
          },
        },
        { status: 503 },
      ),
    ),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <PerkiraanPage />
      </AppProviders>
    </MemoryRouter>,
  );
  expect(
    await screen.findByText('Perkiraan contoh, belum dari model DS'),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Perbarui perkiraan' }));
  expect(
    await screen.findByText(
      'Server perkiraan sedang menyala, coba 1 menit lagi.',
    ),
  ).toBeInTheDocument();
  expect(screen.getByText('Rempah Pagi')).toBeInTheDocument();
});
