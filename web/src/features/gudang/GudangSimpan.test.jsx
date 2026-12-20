import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { GudangPage } from './GudangPage.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => server.use(http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { produk: [] } }))));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

it('menolak alasan selisih yang hanya berisi spasi dan memangkas spasi saat dikirim', async () => {
  let terkirim = null;
  server.use(
    http.get('/api/v1/gudang', () => HttpResponse.json({
      data: {
        sudahPernahDihitung: true,
        hitungTerakhir: '2026-12-14T09:00:00Z',
        produk: [{ produkId: 'AL', isi: 20 }],
      },
    })),
    http.get('/api/v1/produk', () => HttpResponse.json({
      data: [{ id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true }],
    })),
    http.post('/api/v1/gudang/hitung-rak', async ({ request }) => {
      terkirim = await request.json();
      return HttpResponse.json({ data: { hitungRakId: '1', selisih: [] } }, { status: 201 });
    }),
  );

  render(<MemoryRouter><AppProviders><GudangPage /></AppProviders></MemoryRouter>);
  fireEvent.change(await screen.findByLabelText('Rempah Pagi'), { target: { value: '25' } });
  fireEvent.change(screen.getByLabelText(/Alasan selisih/), { target: { value: '    ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan hitung rak' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(/alasan selisih/i);
  expect(terkirim).toBeNull();
  expect(screen.getByLabelText('Rempah Pagi')).toHaveValue(25);

  fireEvent.change(screen.getByLabelText(/Alasan selisih/), { target: { value: '  Tambahan paket retur  ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan hitung rak' }));
  await waitFor(() => expect(terkirim).toEqual({
    baris: [{ produkId: 'AL', hitungan: 25, alasan: 'Tambahan paket retur' }],
  }));
});

it('menampilkan total stok terhitung tanpa mengubah stok kosong menjadi nol', async () => {
  server.use(
    http.get('/api/v1/gudang', () => HttpResponse.json({ data: { sudahPernahDihitung: false, produk: [] } })),
    http.get('/api/v1/produk', () => HttpResponse.json({
      data: [
        { id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true },
        { id: 'JA', nama: 'Jahe Hangat', jenis: 'sachet', aktif: true },
      ],
    })),
  );

  render(<MemoryRouter><AppProviders><GudangPage /></AppProviders></MemoryRouter>);
  const barisTotalKosong = (await screen.findByText('Total')).closest('tr');
  expect(within(barisTotalKosong).getAllByRole('cell')[1]).toHaveTextContent(/^–$/);
  cleanup();

  server.use(
    http.get('/api/v1/gudang', () => HttpResponse.json({
      data: {
        sudahPernahDihitung: true,
        hitungTerakhir: '2026-12-14T09:00:00Z',
        produk: [{ produkId: 'AL', isi: 0, cukupHari: 0 }, { produkId: 'JA', isi: 800, cukupHari: 10 }],
      },
    })),
  );
  render(<MemoryRouter><AppProviders><GudangPage /></AppProviders></MemoryRouter>);
  const barisTotalTerisi = (await screen.findByText('Total')).closest('tr');
  expect(within(barisTotalTerisi).getAllByRole('cell')[1]).toHaveTextContent('800');
});

it('mempertahankan isian saat gagal lalu mengosongkan draft setelah simpan ulang berhasil', async () => {
  let gagal = true;
  server.use(
    http.get('/api/v1/gudang', () => HttpResponse.json({
      data: { sudahPernahDihitung: true, hitungTerakhir: '2026-12-14T09:00:00Z', produk: [{ produkId: 'AL', isi: 500 }] },
    })),
    http.get('/api/v1/produk', () => HttpResponse.json({
      data: [{ id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true }],
    })),
    http.post('/api/v1/gudang/hitung-rak', () => {
      if (gagal) return new HttpResponse(null, { status: 503 });
      return HttpResponse.json({ data: { hitungRakId: '2', selisih: [] } }, { status: 201 });
    }),
  );

  render(<MemoryRouter><AppProviders><GudangPage /></AppProviders></MemoryRouter>);
  fireEvent.change(await screen.findByLabelText('Rempah Pagi'), { target: { value: '450' } });
  fireEvent.change(screen.getByLabelText(/Alasan selisih/), { target: { value: '2 pak sampel' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan hitung rak' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Periksa isian.');
  expect(screen.getByLabelText('Rempah Pagi')).toHaveValue(450);
  expect(screen.getByLabelText(/Alasan selisih/)).toHaveValue('2 pak sampel');

  gagal = false;
  fireEvent.click(screen.getByRole('button', { name: 'Simpan hitung rak' }));
  await waitFor(() => expect(screen.getByLabelText('Rempah Pagi')).toHaveValue(null));
  expect(screen.getByLabelText(/Alasan selisih/)).toHaveValue('');
  expect(screen.getByRole('status')).toHaveTextContent('Hitung rak tersimpan.');
});
