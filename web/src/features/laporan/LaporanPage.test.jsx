import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { LaporanPage } from './LaporanPage.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
it('changes the monthly data when kind or date filters change', async () => {
  const filters = [];
  server.use(
    http.get('/api/v1/laporan/ringkasan', ({ request }) => {
      const query = new URL(request.url).searchParams;
      filters.push({ jenis: query.get('jenis'), dari: query.get('dari') });
      return HttpResponse.json({
        data: {
          kartu: { pemesanTerbesar: null },
          perBulan: [{ bulan: '2026-01', sachet: 100, ['kg']: 5, omzet: 1000 }],
        },
      });
    }),
    http.get('/api/v1/laporan/pola-pemesan', () =>
      HttpResponse.json({ data: [] }),
    ),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <LaporanPage />
      </AppProviders>
    </MemoryRouter>,
  );
  expect(await screen.findByText('2026-01')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Kiloan' }));
  await waitFor(() =>
    expect(filters.some((filter) => filter.jenis === 'kiloan')).toBe(true),
  );
  fireEvent.change(screen.getByLabelText('Dari tanggal'), {
    target: { value: '2026-01-01' },
  });
  await waitFor(() =>
    expect(filters.some((filter) => filter.dari === '2026-01-01')).toBe(true),
  );
});
