import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { PesananPage } from './PesananPage.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); server.resetHandlers(); });
afterAll(() => server.close());
beforeEach(() => server.use(
  http.get('/api/v1/pesanan/ringkasan', () => HttpResponse.json({ data: { belumDikirim: { jumlahNota: 1 }, belumLunas: { jumlahNota: 2, nominal: 500000 }, bulanIni: { bulan: '2026-12', jumlahNota: 3, nominal: 1500000 } } })),
  http.get('/api/v1/pemesan', () => HttpResponse.json({ data: [{ id: 'p-1', nama: 'Mitra Padang', aktif: true }] })),
  http.get('/api/v1/produk', () => HttpResponse.json({ data: [] })),
));

it('merangkum lebih dari enam produk dengan field terstruktur tanpa memecah koma serta menampilkan label status', async () => {
  const tujuhProduk = ['Jahe, Gula Aren', 'Kunyit Asam', 'Rempah Pagi', 'Secang', 'Temulawak', 'Kopi Rempah', 'Teh Herbal'];
  server.use(http.get('/api/v1/pesanan', () => HttpResponse.json({
    data: [
      { id: 'n1', ['no']: '010', tanggal: '2026-12-15', pemesan: { nama: 'Mitra Padang' }, namaProduk: tujuhProduk, jumlahProduk: 7, ringkas: 'raw', totalSachet: 2500, totalKg: 3.5, total: 1200000, dibayar: 400000, sisa: 800000, statusKirim: 'dikirim', statusBayar: 'sebagian', revisi: 1 },
      { id: 'n2', ['no']: '009', tanggal: '2026-12-14', pemesan: { nama: 'Kafe Kilo' }, namaProduk: ['Bubuk Kopi'], jumlahProduk: 1, ringkas: 'Bubuk Kopi 3 kg', totalSachet: 0, totalKg: 3, total: 300000, dibayar: 0, sisa: 300000, statusKirim: 'baru', statusBayar: 'belum', revisi: 0 },
      { id: 'n3', ['no']: '008', tanggal: '2026-12-13', pemesan: { nama: 'Mitra Batal' }, namaProduk: ['Rempah Pagi'], jumlahProduk: 1, ringkas: 'Rempah Pagi 500', totalSachet: 500, totalKg: 0, total: 200000, dibayar: 0, sisa: 200000, statusKirim: 'batal', statusBayar: 'belum', revisi: 1 },
    ],
    meta: { page: 1, limit: 20, total: 3, jumlahNilai: 1700000 },
  })));
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText(/Jahe, Gula Aren, Kunyit Asam/)).toBeInTheDocument();
  expect(screen.getByText(/\+5 lainnya/)).toBeInTheDocument();
  expect(screen.getByText('2.500 sachet · 3,5 kg')).toBeInTheDocument();
  expect(screen.getByText('3 kg')).toBeInTheDocument();
  expect(screen.queryByText(/\b0 sachet/)).not.toBeInTheDocument();
  expect(screen.getByText('Dikirim')).toBeInTheDocument();
  expect(screen.getByText('Sebagian')).toBeInTheDocument();
  expect(screen.getByText('sisa Rp 800.000')).toBeInTheDocument();
  expect(screen.getByText('Batal')).toBeInTheDocument();
  expect(screen.getByText('1–3 dari 3 nota')).toBeInTheDocument();
});

it('mereset ke halaman 1 saat urutan berubah dari halaman lebih dari satu dan menangani saringan gagal', async () => {
  const queries = [];
  let shouldFail = false;
  server.use(http.get('/api/v1/pesanan', ({ request }) => {
    const params = new URL(request.url).searchParams;
    queries.push({ page: params.get('page'), urut: params.get('urut'), kirim: params.get('kirim') });
    if (shouldFail) return HttpResponse.json({ error: { message: 'Gagal.' } }, { status: 500 });
    return HttpResponse.json({
      data: [{ id: `n-${params.get('page')}`, ['no']: '021', tanggal: '2026-12-15', pemesan: { nama: 'Mitra Padang' }, namaProduk: ['Rempah'], jumlahProduk: 1, ringkas: 'Rempah 500', totalSachet: 500, totalKg: 0, total: 100000, dibayar: 100000, sisa: 0, statusKirim: 'dikirim', statusBayar: 'lunas', revisi: 0 }],
      meta: { page: Number(params.get('page') || 1), limit: 1, total: 2, jumlahNilai: 200000 },
    });
  }));
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Berikutnya' }));
  await waitFor(() => expect(queries.at(-1)).toMatchObject({ page: '2' }));
  fireEvent.click(screen.getByRole('button', { name: /Saring/ }));
  fireEvent.change(screen.getByLabelText('Urutkan'), { target: { value: 'nilai' } });
  await waitFor(() => expect(queries.at(-1)).toMatchObject({ page: '1', urut: 'nilai' }));
  fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }));
  expect(screen.getByRole('button', { name: 'Hapus saringan urut' })).toHaveTextContent('Nilai terbesar');
  shouldFail = true;
  fireEvent.click(screen.getByRole('button', { name: /Saring/ }));
  fireEvent.change(screen.getByLabelText('Kirim'), { target: { value: 'batal' } });
  fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/Daftar nota gagal dimuat/);
  shouldFail = false;
  fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
  expect(await screen.findByText('021')).toBeInTheDocument();
});

it('mencetak nota berstatus batal dengan tanda dibatalkan dan sisa tagihan', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => {});
  server.use(
    http.get('/api/v1/pesanan', () => HttpResponse.json({
      data: [{ id: 'nota-batal', ['no']: '099', tanggal: '2026-12-16', pemesan: { nama: 'Mitra Batal' }, namaProduk: ['Rempah'], jumlahProduk: 1, ringkas: 'Rempah 500', totalSachet: 500, totalKg: 0, total: 50000, dibayar: 10000, sisa: 40000, statusKirim: 'batal', statusBayar: 'sebagian', revisi: 1 }],
      meta: { page: 1, limit: 20, total: 1, jumlahNilai: 50000 },
    })),
    http.get('/api/v1/pesanan/nota-batal', () => HttpResponse.json({
      data: { id: 'nota-batal', ['no']: '099', tanggal: '2026-12-16', pemesan: { nama: 'Mitra Batal' }, baris: [{ produkId: 'AL', nama: 'Rempah', qty: 500, unit: 'pcs', harga: 100 }], pembayaran: [{ tanggal: '2026-12-16', nominal: 10000, cara: 'transfer' }], diskon: 0, ongkir: 0, total: 50000, statusKirim: 'batal', statusBayar: 'sebagian', revisi: 1 },
    })),
  );
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Lihat nota' }));
  expect(await screen.findByText('Dibatalkan')).toBeInTheDocument();
  expect(screen.getByAltText('Boja Bhumi')).toHaveAttribute('src', '/boja.png');
  expect(screen.getByText('Rp 40.000')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cetak / simpan PDF' }));
  expect(print).toHaveBeenCalledOnce();
  print.mockRestore();
});
