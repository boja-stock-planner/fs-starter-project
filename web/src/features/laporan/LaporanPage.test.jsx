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
it('draws the monthly chart with accessible quantities and labels the history scope', async () => {
  server.use(
    http.get('/api/v1/laporan/ringkasan', () => HttpResponse.json({ data: { kartu: {}, perBulan: [{ bulan: '2026-01', sachet: 0, omzet: 0 }] } })),
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [{ pemesanId: 'p', nama: 'Pemesan Uji', pola: 'teratur', riwayat: ['2026-01-01', '2026-03-01'], berikutnya: '2026-04-01' }] })),
    http.get('/api/v1/laporan/produk-teratas', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/laporan/ritme-produksi', () => HttpResponse.json({ data: { total30Hari: 0, unit: 'pcs', pilihan: [] } })),
  );
  render(<MemoryRouter><AppProviders><LaporanPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByRole('img', { name: 'Jumlah pesanan per bulan' })).toBeInTheDocument();
  expect(await screen.findByRole('img', { name: 'Tanggal pesan tiap pemesan' })).toBeInTheDocument();
  expect(screen.getByText(/Seluruh riwayat sachet/)).toBeInTheDocument();
  expect(screen.getByText('Agregat nota belum tersedia.')).toBeInTheDocument();
  const circles = screen.getByRole('img', { name: 'Tanggal pesan tiap pemesan' }).querySelectorAll('circle');
  expect(Number(circles[1].getAttribute('cx')) - Number(circles[0].getAttribute('cx'))).toBeGreaterThan(Number(circles[2].getAttribute('cx')) - Number(circles[1].getAttribute('cx')));
});

it.each([1, 12, 36])('keeps all %i months accessible with sparse short chart labels and rupiah', async (count) => {
  const months = Array.from({ length: count }, (unused, index) => ({ bulan: `${2024 + Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, '0')}`, sachet: (index + 1) * 100, omzet: 1000 }));
  server.use(
    http.get('/api/v1/laporan/ringkasan', () => HttpResponse.json({ data: { ringkasan: { qty: 1200, unit: 'pcs', jumlahNota: 4, nilaiPesanan: 15000, rataPerNota: 300 }, kartu: { omzetBulanIni: 15000, omzetBanding: { rata4Bulan: 0 }, belumLunas: { nominal: 5000 }, uangDiGudang: null }, perBulan: months } })),
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/laporan/produk-teratas', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/laporan/ritme-produksi', () => HttpResponse.json({ data: { total30Hari: null, unit: null, pilihan: [] } })),
  );
  render(<MemoryRouter><AppProviders><LaporanPage /></AppProviders></MemoryRouter>);
  const chart = await screen.findByRole('img', { name: 'Jumlah pesanan per bulan' });
  const bars = chart.querySelectorAll('rect');
  expect(bars).toHaveLength(count);
  expect(Number(bars[0].getAttribute('width'))).toBeLessThanOrEqual(60);
  const ticks = [...chart.querySelectorAll('text.chart-x-label')];
  expect(ticks.length).toBeGreaterThanOrEqual(1);
  expect(ticks.length).toBeLessThanOrEqual(6);
  for (let i = 1; i < ticks.length; i += 1) {
    expect(Number(ticks[i].getAttribute('x')) - Number(ticks[i - 1].getAttribute('x'))).toBeGreaterThanOrEqual(45);
  }
  fireEvent.click(screen.getByText('Lihat angka per bulan'));
  expect(screen.getByRole('table', { name: 'Rincian pesanan per bulan' }).querySelectorAll('tbody tr')).toHaveLength(count);
  expect(screen.getAllByText('Rp 15.000').length).toBeGreaterThanOrEqual(1);
  expect(screen.getByText('Rp 5.000')).toBeInTheDocument();
  expect(screen.getByText('300 sachet')).toBeInTheDocument();
  expect(screen.queryByText('Rp 300')).not.toBeInTheDocument();
  expect(screen.queryByText(/– –\/30 hari/)).not.toBeInTheDocument();
});

it('formats top products header and recommended rhythm cells without awkward wrapping', async () => {
  server.use(
    http.get('/api/v1/laporan/ringkasan', () => HttpResponse.json({ data: { kartu: {}, perBulan: [] } })),
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [{ pemesanId: 'd', nama: 'Dumai', pola: 'belum_ada', jarakRata: null, berikutnya: null }] })),
    http.get('/api/v1/laporan/produk-teratas', () => HttpResponse.json({ data: [{ produkId: 'AL', nama: 'Rempah Pagi', qty: 14500, unit: 'sachet' }] })),
    http.get('/api/v1/laporan/ritme-produksi', () => HttpResponse.json({ data: { total30Hari: 12000, unit: 'sachet', pilihan: [{ kali: 2, perKali: 6000, hariKemas: 3, umur: 8, disarankan: true }] } })),
  );
  render(<MemoryRouter><AppProviders><LaporanPage /></AppProviders></MemoryRouter>);
  const subtitle = await screen.findByText('Sesuai filter');
  expect(subtitle.closest('.card-h')).not.toBeNull();
  const badge = screen.getByText('Disarankan');
  expect(badge).toHaveClass('chip', 'st-aman');
  expect(screen.getByText('6.000 sachet')).toHaveClass('col-nowrap', 'r');
  expect(screen.queryByText('belum_ada')).not.toBeInTheDocument();
  expect(screen.getByText('Belum ada pesanan')).toBeInTheDocument();
});

it('explains when the report service is unavailable', async () => {
  server.use(http.get('/api/v1/laporan/*', () => HttpResponse.json({ error: { message: 'Tidak tersedia' } }, { status: 503 })));
  render(<MemoryRouter><AppProviders><LaporanPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('Laporan belum dapat dimuat. Coba lagi.')).toBeInTheDocument();
});
