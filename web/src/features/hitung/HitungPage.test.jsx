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
import { HitungPage } from './HitungPage.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
it('updates calculations when the quantity changes', async () => {
  const quantities = [];
  server.use(
    http.get('/api/v1/produk', () =>
      HttpResponse.json({
        data: [{ id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true }],
      }),
    ),
    http.get('/api/v1/saran-produksi', () =>
      HttpResponse.json({
        data: { produk: [{ produkId: 'AL', perlu: 1500 }] },
      }),
    ),
    http.post('/api/v1/hitung-produksi', async ({ request }) => {
      const body = await request.json();
      quantities.push(body.sachet[0].qty);
      return HttpResponse.json({
        data: {
          totalSachet: body.sachet[0].qty,
          giling: [],
          luar: [],
          kemasan: [],
          jadwal: {
            hariGiling: 1,
            hariKemas: 1,
            mulai: '2026-12-17',
            selesai: '2026-12-19',
          },
          peringatan: [],
          teksWa: 'Rencana produksi',
        },
      });
    }),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <HitungPage />
      </AppProviders>
    </MemoryRouter>,
  );
  const input = await screen.findByLabelText('Jumlah sachet');
  await waitFor(() => expect(quantities).toContain(1500));
  fireEvent.change(input, { target: { value: '2000' } });
  await waitFor(() => expect(quantities).toContain(2000));
  expect(await screen.findByText('2.000 sachet')).toBeInTheDocument();
  expect(screen.getByRole('columnheader', { name: 'Siapkan (mentah)' })).toBeInTheDocument();
  expect(screen.getByRole('columnheader', { name: 'Jadi bubuk' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Simpan rencana' }).closest('section')).toHaveTextContent('Jadwal');
  fireEvent.click(screen.getByRole('button', { name: 'Salin rencana untuk WA tim' }));
  expect(await screen.findByLabelText('Tekan lama lalu pilih Salin.')).toHaveValue('Rencana produksi');
});

it('menyimpan hasil hitung sebagai rencana produksi dengan tanggal dari kalender', async () => {
  let submitted;
  server.use(
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'AL', nama: 'Rempah', jenis: 'sachet', aktif: true }] })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { produk: [{ produkId: 'AL', perlu: 1500 }] } })),
    http.post('/api/v1/hitung-produksi', () => HttpResponse.json({ data: { totalSachet: 1500, giling: [], luar: [], kemasan: [], jadwal: { hariGiling: 1, hariKemas: 1, mulai: '2026-12-17', selesai: '2026-12-19' }, peringatan: [], teksWa: '' } })),
    http.post('/api/v1/produksi', async ({ request }) => { submitted = { body: await request.json(), kunci: request.headers.get('Idempotency-Key') }; return HttpResponse.json({ data: { kode: 'PR-2612-1' } }, { status: 201 }); }),
  );
  render(<MemoryRouter initialEntries={['/hitung?mulai=2026-12-22']}><AppProviders><HitungPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Simpan rencana' }));
  await waitFor(() => expect(submitted?.body).toEqual({ mulai: '2026-12-22', baris: [{ produkId: 'AL', rencana: 1500 }] }));
  expect(submitted.kunci).toBeTruthy();
});

it('menerima kiloan desimal untuk menghitung tetapi menahan simpan rencana integer', async () => {
  let kilogram;
  server.use(
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'DT', nama: 'Detox', jenis: 'kiloan', aktif: true }] })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { produk: [] } })),
    http.post('/api/v1/hitung-produksi', async ({ request }) => {
      kilogram = (await request.json()).kiloan[0].kg;
      return HttpResponse.json({ data: { totalSachet: 0, giling: [], luar: [], kemasan: [], jadwal: { hariGiling: 1, hariKemas: 0, mulai: '2026-12-17', selesai: null }, peringatan: [], teksWa: '' } });
    }),
  );
  render(<MemoryRouter><AppProviders><HitungPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Tambah kiloan' }));
  const input = screen.getByRole('spinbutton', { name: 'Kg' });
  expect(input).toHaveAttribute('step', 'any');
  fireEvent.change(input, { target: { value: '1.25' } });
  await waitFor(() => expect(kilogram).toBe(1.25));
  expect(await screen.findByText('Belum tersedia')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Simpan rencana' })).toBeDisabled();
  expect(screen.getByText('Jumlah kiloan untuk rencana harus berupa bilangan bulat.')).toBeInTheDocument();
  expect(screen.queryByRole('columnheader', { name: 'Dipakai di' })).not.toBeInTheDocument();
});

it('menyembunyikan bagian bahan dan rincian jadwal yang kosong lalu menampilkannya saat tersedia', async () => {
  let sertakanRincian = false;
  server.use(
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true }] })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { produk: [{ produkId: 'AL', perlu: 1500 }] } })),
    http.post('/api/v1/hitung-produksi', async ({ request }) => {
      const body = await request.json();
      return HttpResponse.json({
        data: {
          totalSachet: body.sachet[0].qty,
          bubukKg: 7.5,
          mentahKg: 8.33,
          giling: [{ nama: 'Jahe merah', bubukKg: 7.5, mentahKg: 8.33 }],
          luar: sertakanRincian ? [{ nama: 'Kayu manis', ['kg']: 1.5 }] : [],
          kemasan: sertakanRincian ? [{ nama: 'Sachet foil', jumlah: 2000 }] : [],
          jadwal: {
            hariGiling: 1,
            hariKemas: 1,
            mulai: '2026-12-17',
            selesai: '2026-12-19',
            ...(sertakanRincian ? { hari: [{ tanggal: '2026-12-17', kerja: ['Giling'] }, { tanggal: '2026-12-18', kerja: ['Kemas'] }] } : {}),
          },
          peringatan: [],
          teksWa: 'WA',
        },
      });
    }),
  );
  render(<MemoryRouter><AppProviders><HitungPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('Jahe merah')).toBeInTheDocument();
  expect(screen.getByText('Giling 8,33 kg')).toBeInTheDocument();
  expect(screen.getByText('Kemas 1.500 sachet')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Tambahan di luar kantong teh' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Kemasan' })).not.toBeInTheDocument();
  expect(screen.queryByText('Total hari kerja')).not.toBeInTheDocument();
  expect(screen.queryByText(/Batas kirim belum tersedia/)).not.toBeInTheDocument();

  sertakanRincian = true;
  fireEvent.change(screen.getByLabelText('Jumlah sachet'), { target: { value: '2000' } });
  expect(await screen.findByRole('heading', { name: 'Tambahan di luar kantong teh' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Kemasan' })).toBeInTheDocument();
  expect(screen.getByText('Total hari kerja')).toBeInTheDocument();
  expect(screen.getByText('2 hari')).toBeInTheDocument();
});

it('mengizinkan simpan rencana setelah kiloan desimal diubah menjadi bilangan bulat', async () => {
  let tersimpan = null;
  server.use(
    http.get('/api/v1/produk', () => HttpResponse.json({
      data: [
        { id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true },
        { id: 'DT', nama: 'Detox', jenis: 'kiloan', aktif: true },
      ],
    })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { produk: [{ produkId: 'AL', perlu: 1000 }] } })),
    http.post('/api/v1/hitung-produksi', () => HttpResponse.json({
      data: { totalSachet: 1000, giling: [], luar: [], kemasan: [], jadwal: { hariGiling: 1, hariKemas: 1, mulai: '2026-12-17', selesai: '2026-12-18' }, peringatan: [], teksWa: '' },
    })),
    http.post('/api/v1/produksi', async ({ request }) => {
      tersimpan = await request.json();
      return HttpResponse.json({ data: { kode: 'PR-2612-8' } }, { status: 201 });
    }),
  );
  render(<MemoryRouter><AppProviders><HitungPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Tambah kiloan' }));
  const inputKg = screen.getByRole('spinbutton', { name: 'Kg' });
  fireEvent.change(inputKg, { target: { value: '2.5' } });
  expect(await screen.findByText('Jumlah kiloan untuk rencana harus berupa bilangan bulat.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Simpan rencana' })).toBeDisabled();

  fireEvent.change(inputKg, { target: { value: '3' } });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Simpan rencana' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Simpan rencana' }));
  await waitFor(() => expect(tersimpan).toEqual({
    mulai: '2026-12-17',
    baris: [{ produkId: 'AL', rencana: 1000 }, { produkId: 'DT', rencana: 3 }],
  }));
});
