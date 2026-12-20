import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { ProduksiPage } from './ProduksiPage.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => server.use(http.get('/api/v1/produksi/kalender', () => HttpResponse.json({ data: { pesanan: [], prediksi: [], saran: [], hariKerja: [1, 2, 3, 4, 5], libur: [] } }))));
afterEach(() => { cleanup(); server.resetHandlers(); });
afterAll(() => server.close());
it('menampilkan dan mengubah rencana dengan alasan', async () => {
  let perubahan;
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', produk: [] } })),
    http.get('/api/v1/produksi', () => HttpResponse.json({ data: [{ id: 'produksi', kode: 'PR-2612-1', mulai: '2026-12-22', selesai: '2026-12-24', status: 'direncanakan', baris: [{ produkId: 'SA', nama: 'Kapulaga', rencana: 1500, jadi: null }] }] })),
    http.patch('/api/v1/produksi/produksi', async ({ request }) => { perubahan = await request.json(); return HttpResponse.json({ data: {} }); }),
  );
  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  fireEvent.click((await screen.findAllByRole('button', { name: 'Ubah' }))[0]);
  fireEvent.change(screen.getByLabelText('Jumlah Kapulaga'), { target: { value: '1000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
  fireEvent.change(screen.getByLabelText(/Alasan/), { target: { value: 'Ubah jumlah' } });
  fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi' }));
  await waitFor(() => expect(perubahan).toEqual({ mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 1000 }], alasan: 'Ubah jumlah' }));
});
it('memulai, menyelesaikan, dan mencatat kegiatan produksi', async () => {
  let status = 'direncanakan';
  let selesai;
  let catatan;
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', produk: [] } })),
    http.get('/api/v1/produksi', () => HttpResponse.json({ data: [{ id: 'produksi', kode: 'PR-2612-1', mulai: '2026-12-22', selesai: '2026-12-24', status, catatan: [], baris: [{ produkId: 'SA', nama: 'Kapulaga', rencana: 1500, jadi: null }] }] })),
    http.post('/api/v1/produksi/produksi/mulai', () => { status = 'dibuat'; return HttpResponse.json({ data: { status } }); }),
    http.post('/api/v1/produksi/produksi/catatan', async ({ request }) => { catatan = await request.json(); return HttpResponse.json({ data: {} }, { status: 201 }); }),
    http.post('/api/v1/produksi/produksi/selesai', async ({ request }) => { selesai = await request.json(); status = 'selesai'; return HttpResponse.json({ data: { status, tambahGudang: { 'SA': 1400 } } }); }),
  );
  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  fireEvent.click((await screen.findAllByRole('button', { name: 'Mulai dibuat' }))[0]);
  fireEvent.click((await screen.findAllByRole('button', { name: 'Catatan' }))[0]);
  fireEvent.change(screen.getByRole('textbox', { name: 'Catatan produksi' }), { target: { value: 'Kemasan diperiksa' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan catatan' }));
  await waitFor(() => expect(catatan).toEqual({ teks: 'Kemasan diperiksa' }));
  fireEvent.click((await screen.findAllByRole('button', { name: 'Tandai selesai' }))[0]);
  fireEvent.change(screen.getByLabelText('Jadi Kapulaga'), { target: { value: '1400' } });
  fireEvent.change(screen.getByLabelText(/Alasan kalau/), { target: { value: 'Kemasan rusak' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan, tambahkan ke isi gudang' }));
  await waitFor(() => expect(selesai).toEqual({ jadi: [{ produkId: 'SA', jadi: 1400, alasan: 'Kemasan rusak' }] }));
});
it('membuka rincian tanggal dan berpindah bulan lintas tahun', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', produk: [] } })),
    http.get('/api/v1/produksi', () => HttpResponse.json({ data: [] })),
  );
  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: /Lihat 2026-12-16/ }));
  expect(screen.getByText('Belum ada produksi pada tanggal ini.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Tutup' }));
  fireEvent.click(screen.getByRole('button', { name: 'Bulan berikutnya' }));
  expect(await screen.findByRole('heading', { name: 'Januari 2027' })).toBeInTheDocument();
});

it('menampilkan pesanan dan libur dari kalender bulanan', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', produk: [] } })),
    http.get('/api/v1/produksi', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/produksi/kalender', () => HttpResponse.json({ data: { pesanan: [{ id: '1', ['no']: '001', tanggal: '2026-12-16', pemesan: { nama: 'Jambi' }, statusKirim: 'baru' }], prediksi: [], saran: [], hariKerja: [1, 2, 3, 4, 5], libur: ['2026-12-25'] } })),
  );
  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText(/001.*Jambi/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Lihat 2026-12-25/ })).toHaveTextContent('Libur');
});

it('mempertahankan bulan valid dan menampilkan produksi tanpa tanggal selesai', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', produk: [] } })),
    http.get('/api/v1/produksi', () => HttpResponse.json({ data: [{ id: 'belum-jadwal', kode: 'PR-TANPA-JADWAL', mulai: '2026-12-16', selesai: null, status: 'direncanakan', baris: [{ produkId: 'SA', nama: 'Kapulaga', rencana: 1500, unit: 'pcs', jadi: null }] }] })),
  );
  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  const tanggal = await screen.findByRole('button', { name: /Lihat 2026-12-16/ });
  expect(tanggal).toHaveTextContent('PR-TANPA-JADWAL');
  expect(screen.queryByText(/null/)).not.toBeInTheDocument();
  expect(screen.getByText(/Selesai belum tersedia/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Pilih bulan'), { target: { value: '' } });
  expect(screen.getByRole('heading', { name: 'Desember 2026' })).toBeInTheDocument();
  fireEvent.click(tanggal);
  expect(screen.getByRole('dialog')).toHaveTextContent('PR-TANPA-JADWAL');
});

it('tidak menampilkan produksi batal dalam kegiatan tanggal', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', produk: [] } })),
    http.get('/api/v1/produksi', () => HttpResponse.json({ data: [{ id: 'batal', kode: 'PR-BATAL', mulai: '2026-12-16', selesai: '2026-12-18', status: 'batal', baris: [] }] })),
  );
  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: /Lihat 2026-12-16/ }));
  expect(screen.getByRole('dialog')).not.toHaveTextContent('PR-BATAL');
});

it('menjaga produksi batal konsisten antara kalender, rincian tanggal, dan daftar', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', produk: [] } })),
    http.get('/api/v1/produksi', () => HttpResponse.json({ data: [{ id: 'batal', kode: 'PR-BATAL', mulai: '2026-12-16', selesai: '2026-12-18', status: 'batal', baris: [] }] })),
  );
  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  const tanggal = await screen.findByRole('button', { name: /Lihat 2026-12-16/ });
  expect(tanggal).not.toHaveTextContent('PR-BATAL');
  expect(screen.getByRole('cell', { name: 'Dibatalkan' })).toBeInTheDocument();
  fireEvent.click(tanggal);
  expect(screen.getByRole('dialog')).not.toHaveTextContent('PR-BATAL');
});

it('menampilkan produksi tanpa tanggal selesai pada tanggal mulai saja', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', produk: [] } })),
    http.get('/api/v1/produksi', () => HttpResponse.json({ data: [{ id: 'belum-jadwal', kode: 'PR-TANPA-JADWAL', mulai: '2026-12-16', selesai: null, status: 'direncanakan', baris: [{ produkId: 'SA', nama: 'Kapulaga', rencana: 1500, unit: 'sachet', jadi: null }] }] })),
  );
  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByRole('button', { name: /Lihat 2026-12-16/ })).toHaveTextContent('PR-TANPA-JADWAL');
  expect(screen.getByRole('button', { name: /Lihat 2026-12-17/ })).not.toHaveTextContent('PR-TANPA-JADWAL');
  fireEvent.click(screen.getByRole('button', { name: /Lihat 2026-12-16/ }));
  expect(screen.getByRole('dialog')).toHaveTextContent('PR-TANPA-JADWAL');
  expect(screen.getByRole('dialog')).not.toHaveTextContent(/null|undefined/);
});

it('mengabaikan bulan kosong dari kolom pilih bulan tanpa menghapus kalender', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', produk: [] } })),
    http.get('/api/v1/produksi', () => HttpResponse.json({ data: [] })),
  );
  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  await screen.findByRole('heading', { name: 'Desember 2026' });
  fireEvent.change(screen.getByLabelText('Pilih bulan'), { target: { value: '' } });
  expect(screen.getByRole('heading', { name: 'Desember 2026' })).toBeInTheDocument();
  expect(screen.getByLabelText('Pilih bulan')).toHaveValue('2026-12');
  expect(screen.getAllByRole('button', { name: /^Lihat 2026-12-/ })).toHaveLength(31);
});
