import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { delay, http, HttpResponse } from 'msw';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { server } from '../test/server.js';
import { BerandaPage } from '../features/beranda/BerandaPage.jsx';
import { GudangPage } from '../features/gudang/GudangPage.jsx';
import { ProduksiPage } from '../features/produksi/ProduksiPage.jsx';

const TANGGAL_HARI_INI = '2026-12-16';
const SARAN_PRODUKSI_ENVELOPE = {
  data: {
    tanggal: TANGGAL_HARI_INI,
    ringkasan: '1 racikan perlu dibuat',
    produk: [
      { produkId: 'AL', nama: 'Rempah Pagi', status: 'perlu', isi: 800, cukupHari: 5, perlu: 500, alasan: { perkiraan: 900, langkah: [] } },
      { produkId: 'KA', nama: 'Kunyit Asam', status: 'belum-hitung', isi: null, perlu: null, alasan: null },
    ],
  },
  meta: { perkiraanRun: '2026-12-13', hitungRakTerakhir: '2026-12-14' },
};

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => server.use(
  http.get('/api/v1/saran-produksi', () => HttpResponse.json(SARAN_PRODUKSI_ENVELOPE)),
  http.get('/api/v1/gudang', () => HttpResponse.json({ data: { sudahPernahDihitung: true, hitungTerakhir: '2026-12-14T09:00:00Z', produk: [{ produkId: 'AL', isi: 800, cukupHari: 5 }] } })),
  http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true }, { id: 'KA', nama: 'Kunyit Asam', jenis: 'sachet', aktif: true }] })),
  http.get('/api/v1/produksi', () => HttpResponse.json({ data: [{ id: 'produksi', kode: 'PR-2612-1', mulai: TANGGAL_HARI_INI, selesai: null, status: 'direncanakan', baris: [{ produkId: 'AL', nama: 'Rempah Pagi', rencana: 500, unit: 'sachet', jadi: null }] }] })),
  http.get('/api/v1/produksi/kalender', () => HttpResponse.json({ data: { produksi: [], pesanan: [], prediksi: [], saran: [], hariKerja: [1, 2, 3, 4, 5], libur: [] } })),
  http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
  http.get('/api/v1/laporan/ritme-produksi', () => HttpResponse.json({ data: { pilihan: [{ kali: 2, perKali: 1000, disarankan: true }] } })),
));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

function renderNavigationWithSharedCache(startPath) {
  const sharedClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={sharedClient}>
      <MemoryRouter initialEntries={[startPath]}>
        <nav>
          <Link to="/gudang">Ke Gudang</Link>
          <Link to="/produksi">Ke Produksi</Link>
        </nav>
        <Routes>
          <Route path="/beranda" element={<BerandaPage />} />
          <Route path="/gudang" element={<GudangPage />} />
          <Route path="/produksi" element={<ProduksiPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return sharedClient;
}

it('membaca cache saran produksi dari Gudang saat membuka Produksi', async () => {
  const sharedClient = renderNavigationWithSharedCache('/gudang');
  expect(await screen.findByLabelText('Rempah Pagi')).toBeInTheDocument();
  await screen.findByText('Perlu dibuat');
  expect(sharedClient.getQueryData(['saran-produksi'])).toEqual(SARAN_PRODUKSI_ENVELOPE);

  fireEvent.click(screen.getByRole('link', { name: 'Ke Produksi' }));

  const tanggalHariIni = await screen.findByRole('button', { name: new RegExp(`Lihat ${TANGGAL_HARI_INI}`) });
  expect(tanggalHariIni).toHaveTextContent('PR-2612-1');
  expect(screen.getByRole('heading', { name: 'Desember 2026' })).toBeInTheDocument();
  expect(screen.queryByText(/null|undefined|NaN/)).not.toBeInTheDocument();
});

it('membaca cache saran produksi dari Beranda saat membuka Gudang', async () => {
  const sharedClient = renderNavigationWithSharedCache('/beranda');
  const priority = await screen.findByRole('region', { name: 'Perlu dibuat' });
  expect(within(priority).getByText('Rempah Pagi')).toBeInTheDocument();
  expect(sharedClient.getQueryData(['saran-produksi'])).toEqual(SARAN_PRODUKSI_ENVELOPE);

  server.use(http.get('/api/v1/saran-produksi', () => delay('infinite')));
  fireEvent.click(screen.getByRole('link', { name: 'Ke Gudang' }));

  expect(await screen.findByLabelText('Rempah Pagi')).toBeInTheDocument();
  expect(screen.getByText('Perlu dibuat')).toBeInTheDocument();
  expect(screen.getByText('Isi gudang belum dihitung')).toBeInTheDocument();
  expect(screen.queryByText(/null|undefined|NaN/)).not.toBeInTheDocument();
});

it('memuat Beranda dari cache yang diisi Produksi tanpa kehilangan isi dashboard', async () => {
  const sharedClient = renderNavigationWithSharedCache('/produksi');
  await screen.findByRole('button', { name: new RegExp(`Lihat ${TANGGAL_HARI_INI}`) });
  expect(sharedClient.getQueryData(['saran-produksi'])).toEqual(SARAN_PRODUKSI_ENVELOPE);
  cleanup();

  render(
    <QueryClientProvider client={sharedClient}>
      <MemoryRouter>
        <BerandaPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  const priority = await screen.findByRole('region', { name: 'Perlu dibuat' });
  expect(within(priority).getByText('Rempah Pagi')).toBeInTheDocument();
  expect(screen.getByText('1 racikan perlu dibuat')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Hari ini & besok' })).toBeInTheDocument();
});
