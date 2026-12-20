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
it('keeps a zero forecast actionable and a missing forecast informational', async () => {
  server.use(http.get('/api/v1/perkiraan', () => HttpResponse.json({ data: { run: { model: 'holt', dataSampai: '2026-11-30' }, total: { perkiraan: 0 }, produk: [{ produkId: 'zero', nama: 'Nol sah', perkiraan: 0, bawah: 0, atas: 0 }, { produkId: 'null', nama: 'Belum cukup', perkiraan: null, pesan: 'Data belum cukup.' }] }, meta: { basi: true } })));
  render(<MemoryRouter><AppProviders><PerkiraanPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByRole('button', { name: /Nol sah/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Belum cukup/ })).not.toBeInTheDocument();
  expect(screen.getByText('Perkiraan belum diperbarui.')).toBeInTheDocument();
});

it('explains missing metrics and ranges without inventing zero', async () => {
  server.use(http.get('/api/v1/perkiraan', () => HttpResponse.json({ data: { run: { model: 'holt', dataSampai: null }, total: { perkiraan: 100 }, produk: [{ produkId: 'AL', nama: 'Tanpa metrik', perkiraan: 100, bawah: null, atas: null, mae: null }, { produkId: 'zero', nama: 'Nol metrik', perkiraan: 0, bawah: 0, atas: 0, mae: 0 }] }, meta: {} })));
  render(<MemoryRouter><AppProviders><PerkiraanPage /></AppProviders></MemoryRouter>);
  const missing = await screen.findByRole('button', { name: /Tanpa metrik/ });
  expect(missing).toHaveTextContent('Kisaran belum tersedia');
  expect(missing).toHaveTextContent('Galat belum tersedia');
  expect(missing).not.toHaveTextContent('±–');
  expect(screen.getByRole('button', { name: /Nol metrik/ })).toHaveTextContent('biasanya meleset ±0');
  expect(screen.getByText('Batas data pesanan belum tersedia.')).toBeInTheDocument();
});

it('shows detail drawer with sparse history ticks and clear missing-metric text', async () => {
  const history = Array.from({ length: 12 }, (unused, index) => ({
    bulan: `2026-${String(index + 1).padStart(2, '0')}`,
    sachet: (index + 1) * 100,
  }));
  server.use(
    http.get('/api/v1/perkiraan', () => HttpResponse.json({
      data: {
        run: { model: 'holt', dataSampai: '2026-12-12' },
        total: { perkiraan: 500 },
        produk: [{ produkId: 'AL', nama: 'Rempah Pagi', perkiraan: 500, bawah: null, atas: null, mae: null, tren: { arah: 'naik', label: 'naik dari biasanya' } }],
      },
      meta: {},
    })),
    http.get('/api/v1/perkiraan/AL', () => HttpResponse.json({
      data: { produkId: 'AL', nama: 'Rempah Pagi', perkiraan: 500, bawah: null, atas: null, mae: null, riwayat: history, alasan: ['Tren naik'] },
    })),
  );
  render(<MemoryRouter><AppProviders><PerkiraanPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: /Rempah Pagi/ }));
  const chart = await screen.findByRole('img', { name: 'Riwayat pesanan dan perkiraan 30 hari' });
  expect(chart.querySelectorAll('rect')).toHaveLength(13);
  expect(chart.querySelectorAll('text').length).toBeLessThanOrEqual(7);
  expect(screen.getByRole('dialog')).toHaveTextContent('Kisaran belum tersedia');
  expect(screen.getByRole('dialog')).toHaveTextContent('Galat belum tersedia');
});
