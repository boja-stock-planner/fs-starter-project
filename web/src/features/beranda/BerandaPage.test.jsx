import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { BerandaPage } from './BerandaPage.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
it('shows advice and displays the server explanation on demand', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () =>
      HttpResponse.json({
        data: {
          tanggal: '2026-12-16',
          ringkasan: '1 racikan perlu dibuat',
          produk: [
            {
              produkId: 'AL',
              nama: 'Rempah Pagi',
              status: 'perlu',
              perlu: 1500,
              alasan: { langkah: ['Angka dari server'] },
            },
          ],
        },
        meta: {},
      }),
    ),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <BerandaPage />
      </AppProviders>
    </MemoryRouter>,
  );
  expect(await screen.findByText('1 racikan perlu dibuat')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Kenapa?' }));
  expect(screen.getByText('Angka dari server')).toBeInTheDocument();
  expect(
    screen.getByRole('link', { name: 'Hitung bahan & jadwal' }),
  ).toHaveAttribute('href', '/hitung');
});

it('shows upcoming order estimates from customer patterns', async () => {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  server.use(
    http.get('/api/v1/saran-produksi', () =>
      HttpResponse.json({
        data: { ringkasan: '0 racikan perlu dibuat', produk: [] },
        meta: {},
      }),
    ),
    http.get('/api/v1/laporan/pola-pemesan', () =>
      HttpResponse.json({
        data: [
          {
            pemesanId: '1',
            nama: 'Jambi',
            berikutnya: tomorrow,
            pola: 'teratur',
          },
        ],
      }),
    ),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <BerandaPage />
      </AppProviders>
    </MemoryRouter>,
  );
  expect(await screen.findByText(/Jambi/)).toBeInTheDocument();
});
