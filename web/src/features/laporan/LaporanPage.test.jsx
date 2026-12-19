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
  const productFilters = [];
  const rhythmFilters = [];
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
    http.get('/api/v1/laporan/produk-teratas', ({ request }) => {
      const query = new URL(request.url).searchParams;
      productFilters.push({ jenis: query.get('jenis'), dari: query.get('dari') });
      return HttpResponse.json({ data: [{ produkId: 'p', nama: query.get('jenis') === 'kiloan' ? 'Bubuk' : 'Racikan', qty: 5, unit: query.get('jenis') === 'kiloan' ? 'kg' : 'pcs' }] });
    }),
    http.get('/api/v1/laporan/ritme-produksi', ({ request }) => { const query = new URL(request.url).searchParams; rhythmFilters.push({ jenis: query.get('jenis'), dari: query.get('dari') }); return HttpResponse.json({ data: { total30Hari: 120, unit: 'pcs', pilihan: [{ kali: 1, perKali: 120, hariKemas: 1, umur: 31, disarankan: false }] } }); }),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <LaporanPage />
      </AppProviders>
    </MemoryRouter>,
  );
  expect(await screen.findByText('2026-01')).toBeInTheDocument();
  expect(await screen.findByText('Racikan')).toBeInTheDocument();
  expect(await screen.findByText('1× sebulan')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Kiloan' }));
  expect(await screen.findByText('Bubuk')).toBeInTheDocument();
  await waitFor(() =>
    expect(filters.some((filter) => filter.jenis === 'kiloan')).toBe(true),
  );
  fireEvent.change(screen.getByLabelText('Dari tanggal'), {
    target: { value: '2026-01-01' },
  });
  await waitFor(() =>
    expect(filters.some((filter) => filter.dari === '2026-01-01')).toBe(true),
  );
  await waitFor(() => {
    expect(productFilters).toContainEqual({ jenis: 'kiloan', dari: '2026-01-01' });
    expect(rhythmFilters).toContainEqual({ jenis: 'kiloan', dari: '2026-01-01' });
  });
});
