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
beforeEach(() => server.use(http.get('/api/v1/pesanan/ringkasan', () => HttpResponse.json({ data: { belumDikirim: { jumlahNota: 40 }, belumLunas: { jumlahNota: 3, nominal: 1200 }, bulanIni: { bulan: '2026-12', jumlahNota: 52, nominal: 5000 } } }))));
it('mencatat pesanan dengan satu kunci permintaan', async () => {
  let submitted;
  server.use(
    http.get('/api/v1/pesanan', () => HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0, jumlahNilai: 0 } })),
    http.get('/api/v1/pemesan', () => HttpResponse.json({ data: [{ id: 'pemesan', nama: 'Mitra', aktif: true }] })),
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'AL', nama: 'Rempah', jenis: 'sachet', harga: 100, aktif: true }] })),
    http.post('/api/v1/pesanan', async ({ request }) => {
      submitted = { kunci: request.headers.get('Idempotency-Key'), body: await request.json() };
      return HttpResponse.json({ data: { 'no': '001', cekStok: [] } }, { status: 201 });
    }),
  );
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Catat pesanan' }));
  fireEvent.change(await screen.findByLabelText('Pemesan'), { target: { value: 'pemesan' } });
  fireEvent.change(screen.getByLabelText('Tanggal pesan'), { target: { value: '2026-12-16' } });
  fireEvent.change(screen.getByLabelText('Jumlah Rempah'), { target: { value: '5' } });
  expect(screen.getByText('Rempah: 5 bukan kelipatan 500.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pesanan' }));
  await waitFor(() => expect(submitted?.body.baris).toEqual([{ produkId: 'AL', qty: 5 }]));
  expect(submitted.kunci).toBeTruthy();
});
it('membatalkan nota dengan alasan dari detail', async () => {
  let alasan;
  server.use(
    http.get('/api/v1/pesanan', () => HttpResponse.json({ data: [{ id: 'nota', 'no': '001', tanggal: '2026-12-16', pemesan: { nama: 'Mitra' }, ringkas: 'Rempah', total: 500, statusKirim: 'baru', statusBayar: 'belum' }], meta: { page: 1, limit: 20, total: 1, jumlahNilai: 500 } })),
    http.get('/api/v1/pesanan/nota', () => HttpResponse.json({ data: { id: 'nota', 'no': '001', tanggal: '2026-12-16', pemesan: { nama: 'Mitra' }, baris: [{ produkId: 'AL', nama: 'Rempah', qty: 5, unit: 'pcs', harga: 100 }], pembayaran: [], diskon: 0, ongkir: 0, total: 500, statusKirim: 'baru', statusBayar: 'belum' } })),
    http.post('/api/v1/pesanan/nota/batal', async ({ request }) => {
      alasan = (await request.json()).alasan;
      return HttpResponse.json({ data: { statusKirim: 'batal' } });
    }),
  );
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  fireEvent.click((await screen.findAllByRole('button', { name: 'Lihat nota' }))[0]);
  fireEvent.click(await screen.findByRole('button', { name: 'Batalkan nota' }));
  fireEvent.change(screen.getByLabelText(/Alasan/), { target: { value: 'Mitra membatalkan' } });
  fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi' }));
  await waitFor(() => expect(alasan).toBe('Mitra membatalkan'));
});
it('mengirim koreksi jumlah beserta alasan', async () => {
  let koreksi;
  server.use(
    http.get('/api/v1/pesanan', () => HttpResponse.json({ data: [{ id: 'nota', 'no': '001', tanggal: '2026-12-16', pemesan: { nama: 'Mitra' }, ringkas: 'Rempah', total: 500, statusKirim: 'baru', statusBayar: 'belum' }], meta: { page: 1, limit: 20, total: 1, jumlahNilai: 500 } })),
    http.get('/api/v1/pesanan/nota', () => HttpResponse.json({ data: { id: 'nota', 'no': '001', tanggal: '2026-12-16', pemesan: { nama: 'Mitra' }, baris: [{ produkId: 'AL', nama: 'Rempah', qty: 5, unit: 'pcs', harga: 100 }], pembayaran: [], diskon: 0, ongkir: 0, total: 500, statusKirim: 'baru', statusBayar: 'belum' } })),
    http.patch('/api/v1/pesanan/nota', async ({ request }) => { koreksi = await request.json(); return HttpResponse.json({ data: {} }); }),
  );
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  fireEvent.click((await screen.findAllByRole('button', { name: 'Lihat nota' }))[0]);
  fireEvent.click(await screen.findByRole('button', { name: 'Koreksi' }));
  fireEvent.change(screen.getByLabelText('Jumlah Rempah'), { target: { value: '3' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan koreksi' }));
  fireEvent.change(screen.getByLabelText(/Alasan/), { target: { value: 'Salah ketik' } });
  fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi' }));
  await waitFor(() => expect(koreksi).toEqual({ baris: [{ produkId: 'AL', qty: 3 }], alasan: 'Salah ketik' }));
});
it('memperbarui status kirim dan pembayaran tanpa memuat ulang', async () => {
  let statusKirim = 'baru';
  let statusBayar = 'belum';
  server.use(
    http.get('/api/v1/pesanan', () => HttpResponse.json({ data: [{ id: 'nota', 'no': '001', tanggal: '2026-12-16', pemesan: { nama: 'Mitra' }, ringkas: 'Rempah', total: 500, statusKirim, statusBayar }], meta: { page: 1, limit: 20, total: 1, jumlahNilai: 500 } })),
    http.get('/api/v1/pesanan/nota', () => HttpResponse.json({ data: { id: 'nota', 'no': '001', tanggal: '2026-12-16', pemesan: { nama: 'Mitra' }, baris: [{ produkId: 'AL', nama: 'Rempah', qty: 5, unit: 'pcs', harga: 100 }], pembayaran: [], diskon: 0, ongkir: 0, total: 500, statusKirim, statusBayar } })),
    http.post('/api/v1/pesanan/nota/kirim', () => { statusKirim = 'dikirim'; return HttpResponse.json({ data: { statusKirim } }); }),
    http.post('/api/v1/pesanan/nota/pembayaran', () => { statusBayar = 'lunas'; return HttpResponse.json({ data: { dibayar: 500, sisa: 0, statusBayar } }, { status: 201 }); }),
  );
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  fireEvent.click((await screen.findAllByRole('button', { name: 'Lihat nota' }))[0]);
  fireEvent.click(await screen.findByRole('button', { name: 'Tandai dikirim' }));
  fireEvent.change(screen.getByLabelText('Tanggal kirim'), { target: { value: '2026-12-17' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pengiriman' }));
  await screen.findByText(/Dikirim · Belum bayar/);
  fireEvent.click(screen.getByRole('button', { name: 'Catat bayar' }));
  fireEvent.change(screen.getByLabelText('Tanggal bayar'), { target: { value: '2026-12-18' } });
  fireEvent.change(screen.getByLabelText('Nominal diterima'), { target: { value: '500' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pembayaran' }));
  await screen.findByText(/Dikirim · Lunas/);
});

it('mengisi formulir dari saran pemesan', async () => {
  server.use(
    http.get('/api/v1/pesanan', () => HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0, jumlahNilai: 0 } })),
    http.get('/api/v1/pemesan', () => HttpResponse.json({ data: [{ id: 'pemesan', nama: 'Mitra', aktif: true }] })),
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'AL', nama: 'Rempah', jenis: 'sachet', harga: 100, aktif: true }] })),
    http.get('/api/v1/pesanan/saran', () => HttpResponse.json({ data: { dasar: 'rata-rata 3 nota terakhir', baris: [{ produkId: 'AL', qty: 1000 }] } })),
  );
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Catat pesanan' }));
  fireEvent.change(await screen.findByLabelText('Pemesan'), { target: { value: 'pemesan' } });
  fireEvent.click(screen.getByRole('button', { name: 'Isi dari saran' }));
  await waitFor(() => expect(screen.getByLabelText('Jumlah Rempah')).toHaveValue(1000));
});
it('mencetak nota dari detail', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => {});
  server.use(
    http.get('/api/v1/pesanan', () => HttpResponse.json({ data: [{ id: 'nota', 'no': '001', tanggal: '2026-12-16', pemesan: { nama: 'Mitra' }, ringkas: 'Rempah', total: 500, statusKirim: 'baru', statusBayar: 'belum' }], meta: { page: 1, limit: 20, total: 1, jumlahNilai: 500 } })),
    http.get('/api/v1/pesanan/nota', () => HttpResponse.json({ data: { id: 'nota', 'no': '001', tanggal: '2026-12-16', pemesan: { nama: 'Mitra' }, baris: [{ produkId: 'AL', nama: 'Rempah', qty: 5, unit: 'pcs', harga: 100 }], pembayaran: [], diskon: 0, ongkir: 0, total: 500, statusKirim: 'baru', statusBayar: 'belum' } })),
  );
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  fireEvent.click((await screen.findAllByRole('button', { name: 'Lihat nota' }))[0]);
  fireEvent.click(await screen.findByRole('button', { name: 'Cetak / simpan PDF' }));
  expect(print).toHaveBeenCalledOnce();
  print.mockRestore();
});
it('mengunduh Excel dengan saringan aktif', async () => {
  let kirim;
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  URL.createObjectURL = vi.fn(() => 'blob:nota');
  URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  server.use(
    http.get('/api/v1/pesanan', () => HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0, jumlahNilai: 0 } })),
    http.get('/api/v1/pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/pesanan/export.xlsx', ({ request }) => { kirim = new URL(request.url).searchParams.get('kirim'); return new HttpResponse('xlsx'); }),
  );
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Saring' }));
  fireEvent.change(screen.getByLabelText('Kirim'), { target: { value: 'baru' } });
  fireEvent.click(screen.getByRole('button', { name: 'Tutup' }));
  fireEvent.click(screen.getByRole('button', { name: 'Unduh Excel' }));
  await waitFor(() => expect(kirim).toBe('baru'));
  await waitFor(() => expect(click).toHaveBeenCalledOnce());
  click.mockRestore();
  URL.createObjectURL = originalCreate;
  URL.revokeObjectURL = originalRevoke;
});
it('mengonsumsi shortcut catat pesanan dari beranda', async () => {
  server.use(
    http.get('/api/v1/pesanan', () => HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0, jumlahNilai: 0 } })),
    http.get('/api/v1/pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [] })),
  );
  render(<MemoryRouter initialEntries={['/pesanan?baru=1']}><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByRole('button', { name: 'Simpan pesanan' })).toBeInTheDocument();
});
it('mengonsumsi saringan kirim dari beranda dan menghapus chip', async () => {
  const saringan = [];
  server.use(http.get('/api/v1/pesanan', ({ request }) => {
    saringan.push(new URL(request.url).searchParams.get('kirim'));
    return HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0, jumlahNilai: 0 } });
  }));
  render(<MemoryRouter initialEntries={['/pesanan?kirim=baru']}><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  await waitFor(() => expect(saringan).toContain('baru'));
  fireEvent.click(screen.getByRole('button', { name: 'Hapus saringan kirim' }));
  await waitFor(() => expect(saringan).toContain(null));
});

it('menampilkan ringkasan global lalu menyaring seluruh tagihan belum lunas', async () => {
  let bayar;
  server.use(http.get('/api/v1/pesanan', ({ request }) => {
    bayar = new URL(request.url).searchParams.get('bayar');
    return HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0, jumlahNilai: 0 } });
  }));
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('40 nota')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Belum lunas Rp 1.200/ }));
  await waitFor(() => expect(bayar).toBe('belum-lunas'));
  expect(screen.getByRole('button', { name: 'Hapus saringan bayar' })).toBeInTheDocument();
});
it('menyaring seluruh bulan dari KPI dengan batas tanggal yang benar', async () => {
  let rentang;
  server.use(http.get('/api/v1/pesanan', ({ request }) => {
    const query = new URL(request.url).searchParams;
    rentang = [query.get('dari'), query.get('sampai'), query.get('page')];
    return HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0, jumlahNilai: 0 } });
  }));
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: /Bulan ini · 2026-12/ }));
  await waitFor(() => expect(rentang).toEqual(['2026-12-01', '2026-12-31', '1']));
});
it('gagal ringkasan tetap menampilkan daftar nota', async () => {
  server.use(
    http.get('/api/v1/pesanan/ringkasan', () => new HttpResponse(null, { status: 500 })),
    http.get('/api/v1/pesanan', () => HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0, jumlahNilai: 0 } })),
  );
  render(<MemoryRouter><AppProviders><PesananPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('Ringkasan nota gagal dimuat.')).toBeInTheDocument();
  expect(screen.getByText('Tidak ada nota untuk saringan ini.')).toBeInTheDocument();
});
