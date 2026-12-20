import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { ProduksiPage } from './ProduksiPage.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => server.use(
  http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', produk: [] } })),
  http.get('/api/v1/produksi/kalender', () => HttpResponse.json({ data: { pesanan: [], prediksi: [], saran: [], hariKerja: [1, 2, 3, 4, 5, 6], libur: [] } })),
));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

it('mengirim alasan saat jumlah jadi melebihi rencana dan menolak alasan spasi', async () => {
  let payloadSelesai = null;
  server.use(
    http.get('/api/v1/produksi', () => HttpResponse.json({
      data: [{
        id: 'prod-lebih',
        kode: 'PR-2612-7',
        mulai: '2026-12-16',
        selesai: '2026-12-18',
        status: 'dibuat',
        baris: [{ produkId: 'SA', nama: 'Kapulaga', rencana: 1500, jadi: null }],
      }],
    })),
    http.post('/api/v1/produksi/prod-lebih/selesai', async ({ request }) => {
      payloadSelesai = await request.json();
      return HttpResponse.json({ data: { status: 'selesai', tambahGudang: { ['SA']: 1650 } } });
    }),
  );

  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Tandai selesai' }));
  const dialog = screen.getByRole('dialog');
  expect(dialog).toHaveTextContent(/PR-2612-7.*16 Des/);

  fireEvent.change(within(dialog).getByLabelText('Jadi Kapulaga'), { target: { value: '1650' } });
  fireEvent.change(within(dialog).getByLabelText(/Alasan kalau/), { target: { value: '   ' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Simpan, tambahkan ke isi gudang' }));
  expect(within(dialog).getByRole('alert')).toHaveTextContent(/alasan/i);
  expect(payloadSelesai).toBeNull();

  fireEvent.change(within(dialog).getByLabelText(/Alasan kalau/), { target: { value: '  Hasil giling berlebih  ' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Simpan, tambahkan ke isi gudang' }));
  await waitFor(() => expect(payloadSelesai).toEqual({
    jadi: [{ produkId: 'SA', jadi: 1650, alasan: 'Hasil giling berlebih' }],
  }));
});

it('meringkas satuan tanpa menjumlah kg dengan sachet serta merapikan baris tanpa unit', async () => {
  server.use(
    http.get('/api/v1/produksi', () => HttpResponse.json({
      data: [
        {
          id: 'campur',
          kode: 'PR-2612-2',
          mulai: '2026-12-16',
          selesai: '2026-12-18',
          status: 'selesai',
          baris: [
            { produkId: 'AL', nama: 'Rempah Pagi', unit: 'sachet', rencana: 1500, jadi: 0 },
            { produkId: 'JA', nama: 'Jahe Hangat', unit: 'sachet', rencana: 1000, jadi: 1000 },
            { produkId: 'DT', nama: 'Detox Bubuk', unit: 'kg', rencana: 15, jadi: 15 },
          ],
        },
        {
          id: 'tanpa-unit',
          kode: 'PR-2612-3',
          mulai: '2026-12-16',
          selesai: '2026-12-17',
          status: 'direncanakan',
          baris: [{ produkId: 'KA', nama: 'Kunyit Asam', rencana: 1200, jadi: null }],
        },
      ],
    })),
  );

  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  const barisCampur = (await screen.findByText('PR-2612-2')).closest('tr');
  expect(within(barisCampur).getAllByRole('cell')[3]).toHaveTextContent('2.500 sachet');
  expect(within(barisCampur).getAllByRole('cell')[3]).toHaveTextContent('15 kg');
  expect(within(barisCampur).getAllByRole('cell')[3]).not.toHaveTextContent('2.515');
  expect(within(barisCampur).getAllByRole('cell')[4]).toHaveTextContent('1.000 sachet');

  const barisTanpaUnit = screen.getByText('PR-2612-3').closest('tr');
  expect(within(barisTanpaUnit).getAllByRole('cell')[3].textContent).toBe('1.200');
  expect(within(barisTanpaUnit).getAllByRole('cell')[4].textContent).toBe('–');

  fireEvent.click(screen.getByRole('button', { name: /Lihat 2026-12-16/ }));
  const rincianHari = screen.getByRole('dialog');
  expect(rincianHari.textContent).toContain('Kunyit Asam: 1.200');
  expect(rincianHari.textContent).not.toContain('Kunyit Asam: 1.200 ');
});

it('menampilkan produksi lintas tahun dan memisahkan bagian kegiatan pada rincian tanggal', async () => {
  const produksiLintasTahun = {
    id: 'lintas',
    kode: 'PR-2612-9',
    mulai: '2026-12-29',
    selesai: '2027-01-03',
    status: 'direncanakan',
    baris: [{ produkId: 'ST', nama: 'Sereh Telang', unit: 'sachet', rencana: 1500, jadi: null }],
  };
  server.use(
    http.get('/api/v1/produksi', () => HttpResponse.json({ data: [produksiLintasTahun] })),
    http.get('/api/v1/produksi/kalender', () => HttpResponse.json({
      data: {
        pesanan: [{ id: 'ord-1', ['no']: '031', tanggal: '2026-12-29', pemesan: { nama: 'Kafe Rimba' } }],
        prediksi: [{ pemesanId: 'pem-1', nama: 'Warung Lentera', tanggal: '2026-12-29' }],
        saran: [{ produkId: 'AL', nama: 'Rempah Pagi', tanggal: '2026-12-29', perlu: 2500 }],
        hariKerja: [1, 2, 3, 4, 5, 6],
        libur: ['2026-12-29'],
      },
    })),
  );

  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: /Lihat 2026-12-29/ }));
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText('Hari libur')).toBeInTheDocument();
  expect(within(dialog).getByRole('heading', { name: 'Produksi' })).toBeInTheDocument();
  expect(within(dialog).getByRole('heading', { name: 'Pesanan masuk' })).toBeInTheDocument();
  expect(within(dialog).getByRole('heading', { name: 'Kemungkinan pesan' })).toBeInTheDocument();
  expect(within(dialog).getByRole('heading', { name: 'Saran produksi' })).toBeInTheDocument();
  expect(within(dialog).getByRole('link', { name: 'Lihat nota' })).toHaveAttribute('href', '/pesanan?nota=ord-1');
  expect(within(dialog).getByRole('link', { name: /Rencanakan/i })).toHaveAttribute('href', '/hitung?mulai=2026-12-29');

  fireEvent.click(within(dialog).getByRole('button', { name: 'Tutup' }));
  fireEvent.click(screen.getByRole('button', { name: 'Bulan berikutnya' }));
  expect(await screen.findByRole('heading', { name: 'Januari 2027' })).toBeInTheDocument();
  expect(await screen.findByRole('button', { name: /Lihat 2027-01-02/ })).toHaveTextContent('PR-2612-9');
});
