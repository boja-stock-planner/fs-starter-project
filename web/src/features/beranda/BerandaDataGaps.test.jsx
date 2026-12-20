import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { BerandaPage } from './BerandaPage.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => server.use(
  http.get('/api/v1/laporan/ritme-produksi', () => HttpResponse.json({ data: { pilihan: [{ kali: 2, perKali: 1000, disarankan: true }] } })),
  http.get('/api/v1/produksi/kalender', () => HttpResponse.json({ data: { produksi: [], pesanan: [], prediksi: [], saran: [], libur: [] } })),
));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
function serveCalendarToday(calendar) {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', ringkasan: 'Aman', produk: [] } })),
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/produksi/kalender', () => HttpResponse.json({ data: { produksi: [], pesanan: [], prediksi: [], saran: [], libur: [], ...calendar } })),
  );
}
it('does not print NaN when a calendar suggestion has no quantity', async () => {
  serveCalendarToday({ saran: [{ produkId: 'AL', nama: 'Rempah Pagi', tanggal: '2026-12-16' }] });
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('Mulai buat Rempah Pagi')).toBeInTheDocument();
  expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
});
it('shows the calendar suggestion quantity when the server sends it', async () => {
  serveCalendarToday({ saran: [{ produkId: 'AL', nama: 'Rempah Pagi', tanggal: '2026-12-16', perlu: 2500 }] });
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('Mulai buat Rempah Pagi 2.500 sachet')).toBeInTheDocument();
});
it('lists production without an end date on its start date only', async () => {
  const startedToday = { id: 'hari-ini', kode: 'PR-HARI-INI', mulai: '2026-12-16', selesai: null, status: 'direncanakan' };
  const startedLastWeek = { id: 'lama', kode: 'PR-MINGGU-LALU', mulai: '2026-12-09', selesai: null, status: 'direncanakan' };
  serveCalendarToday({ produksi: [startedToday, startedLastWeek] });
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('PR-HARI-INI: direncanakan')).toBeInTheDocument();
  expect(screen.queryByText(/PR-MINGGU-LALU/)).not.toBeInTheDocument();
  expect(screen.queryByText(/null/)).not.toBeInTheDocument();
});
it('does not list cancelled production as today activity', async () => {
  serveCalendarToday({ produksi: [{ id: 'batal', kode: 'PR-BATAL', mulai: '2026-12-16', selesai: '2026-12-17', status: 'batal' }] });
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('Tidak ada kerjaan terjadwal.')).toBeInTheDocument();
  expect(screen.queryByText(/PR-BATAL/)).not.toBeInTheDocument();
});
it('keeps the known production total when one product has no stock count', async () => {
  server.use(
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', ringkasan: 'Sebagian belum dihitung', produk: [
      { produkId: 'AL', nama: 'Rempah Pagi', status: 'segera', perlu: 2500, alasan: { perkiraan: 4500, langkah: [] } },
      { produkId: 'ST', nama: 'Sereh Telang', status: 'perlu', perlu: 1500, alasan: { perkiraan: 1800, langkah: [] } },
      { produkId: 'RP', nama: 'Raga Prima', status: 'belum-hitung', perlu: null, alasan: null },
    ] } })),
  );
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  const kpi = (await screen.findByText('Perlu dibuat', { selector: 'p.eyebrow' })).closest('.kpi');
  expect(within(kpi).getByText('4.000')).toBeInTheDocument();
  expect(within(kpi).getByText(/belum termasuk 1 racikan yang isi gudangnya belum dihitung/i)).toBeInTheDocument();
});
it('separates products with unknown stock from safe products with zero need', async () => {
  server.use(
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', ringkasan: 'Campur', produk: [
      { produkId: 'AA', nama: 'Produk Aman', status: 'aman', perlu: 0, cukupHari: 40, alasan: { perkiraan: 900, langkah: [] } },
      { produkId: 'BB', nama: 'Produk Belum Hitung', status: 'belum-hitung', perlu: null, alasan: null },
      { produkId: 'CC', nama: 'Produk Belum Diperkirakan', status: 'belum', perlu: null, alasan: null },
    ] } })),
  );
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  const safe = await screen.findByRole('region', { name: 'Aman' });
  const unknown = screen.getByRole('region', { name: 'Belum diketahui' });
  expect(within(safe).getByText('Produk Aman')).toBeInTheDocument();
  expect(within(safe).queryByText(/Produk Belum/)).not.toBeInTheDocument();
  expect(within(unknown).getByText('Produk Belum Hitung')).toBeInTheDocument();
  expect(within(unknown).getByText('Produk Belum Diperkirakan')).toBeInTheDocument();
});
it('shows today and tomorrow events from the calendar', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-31', ringkasan: 'Aman', produk: [] } })),
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/produksi/kalender', ({ request }) => {
      const bulan = new URL(request.url).searchParams.get('bulan');
      return HttpResponse.json({ data: { produksi: [], pesanan: bulan === '2027-01' ? [{ id: 'p1', ['no']: '001', tanggal: '2027-01-01', pemesan: { nama: 'Jambi' }, statusKirim: 'baru' }] : [], prediksi: [], saran: [], libur: [] } });
    }),
  );
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('Kirim pesanan Jambi No. 001')).toBeInTheDocument();
});
it('mentions unforecasted products and both unknown types accurately in the KPI subtitle', async () => {
  server.use(
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', ringkasan: 'Campur', produk: [
      { produkId: 'AL', nama: 'Rempah Pagi', status: 'segera', perlu: 1500, alasan: { perkiraan: 3000, langkah: [] } },
      { produkId: 'BB', nama: 'Belum Hitung', status: 'belum-hitung', perlu: null, alasan: null },
      { produkId: 'CC', nama: 'Belum Diperkirakan', status: 'belum', perlu: null, alasan: null },
    ] } })),
  );
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  const kpi = (await screen.findByText('Perlu dibuat', { selector: 'p.eyebrow' })).closest('.kpi');
  expect(within(kpi).getByText('1.500')).toBeInTheDocument();
  expect(within(kpi).getByText(/belum termasuk 1 racikan yang isi gudangnya belum dihitung dan 1 belum bisa diperkirakan/i)).toBeInTheDocument();
});
it('mentions unforecasted products when only belum items exist without showing the stock-count callout', async () => {
  server.use(
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', ringkasan: 'Sebagian belum diperkirakan', produk: [
      { produkId: 'AL', nama: 'Rempah Pagi', status: 'perlu', perlu: 1000, alasan: { perkiraan: 2000, langkah: [] } },
      { produkId: 'CC', nama: 'Belum Diperkirakan', status: 'belum', perlu: null, alasan: null },
    ] } })),
  );
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  const kpi = (await screen.findByText('Perlu dibuat', { selector: 'p.eyebrow' })).closest('.kpi');
  expect(within(kpi).getByText(/belum termasuk 1 racikan yang belum bisa diperkirakan/i)).toBeInTheDocument();
  expect(screen.queryByText(/Hitung isi gudang dulu/)).not.toBeInTheDocument();
});
