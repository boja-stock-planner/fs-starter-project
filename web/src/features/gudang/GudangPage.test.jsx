import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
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
describe('gudang', () => {
  it('shows the empty state and saves the first count', async () => {
    let submitted;
    server.use(
      http.get('/api/v1/gudang', () =>
        HttpResponse.json({ data: { sudahPernahDihitung: false, produk: [] } }),
      ),
      http.get('/api/v1/produk', () =>
        HttpResponse.json({
          data: [
            { id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true },
          ],
        }),
      ),
      http.post('/api/v1/gudang/hitung-rak', async ({ request }) => {
        submitted = await request.json();
        return HttpResponse.json(
          { data: { hitungRakId: '1', selisih: [] } },
          { status: 201 },
        );
      }),
    );
    render(
      <MemoryRouter>
        <AppProviders>
          <GudangPage />
        </AppProviders>
      </MemoryRouter>,
    );
    expect(
      await screen.findByText('Belum pernah dihitung'),
    ).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Keadaan' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Alasan selisih/).tagName).toBe('TEXTAREA');
    fireEvent.change(await screen.findByLabelText('Rempah Pagi'), {
      target: { value: '0' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan hitung rak' }));
    await waitFor(() =>
      expect(submitted).toEqual({ baris: [{ produkId: 'AL', hitungan: 0 }] }),
    );
    await waitFor(() => expect(screen.getByLabelText('Rempah Pagi')).toHaveValue(null));
    expect(screen.getByRole('status')).toHaveTextContent('Hitung rak tersimpan.');
  });
  it('asks for a reason when the count differs and sends it', async () => {
    let submitted;
    server.use(
      http.get('/api/v1/gudang', () =>
        HttpResponse.json({
          data: {
            sudahPernahDihitung: true,
            hitungTerakhir: '2026-12-14T09:00:00Z',
            produk: [{ produkId: 'AL', isi: 20 }],
          },
        }),
      ),
      http.get('/api/v1/produk', () =>
        HttpResponse.json({
          data: [
            { id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true },
          ],
        }),
      ),
      http.post('/api/v1/gudang/hitung-rak', async ({ request }) => {
        submitted = await request.json();
        return HttpResponse.json(
          { data: { hitungRakId: '1', selisih: [] } },
          { status: 201 },
        );
      }),
    );
    render(
      <MemoryRouter>
        <AppProviders>
          <GudangPage />
        </AppProviders>
      </MemoryRouter>,
    );
    fireEvent.change(await screen.findByLabelText('Rempah Pagi'), {
      target: { value: '18' },
    });
    expect(screen.getByLabelText(/Alasan selisih/)).toBeRequired();
    expect(screen.getByText(/Hitung rak terakhir:/)).toHaveTextContent('16.00.00 WIB');
    fireEvent.change(screen.getByLabelText(/Alasan selisih/), {
      target: { value: '2 dus dibawa ke kafe' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan hitung rak' }));
    await waitFor(() =>
      expect(submitted.baris[0]).toEqual({
        produkId: 'AL',
        hitungan: 18,
        alasan: '2 dus dibawa ke kafe',
      }),
    );
  });
  it.each(['/api/v1/gudang', '/api/v1/produk'])(
    'shows an error and withholds the count form when %s fails',
    async (failedEndpoint) => {
      server.use(
        http.get('/api/v1/gudang', () =>
          HttpResponse.json({ data: { sudahPernahDihitung: false, produk: [] } }),
        ),
        http.get('/api/v1/produk', () => HttpResponse.json({ data: [] })),
      );
      server.use(
        http.get(failedEndpoint, () => new HttpResponse(null, { status: 503 })),
      );
      render(
        <MemoryRouter>
          <AppProviders>
            <GudangPage />
          </AppProviders>
        </MemoryRouter>,
      );
      expect(await screen.findByRole('alert')).toHaveTextContent('Periksa isian.');
      expect(screen.queryByRole('button', { name: 'Simpan hitung rak' })).not.toBeInTheDocument();
    },
  );
});

it('mempertahankan hitungan dan alasan ketika penyimpanan gagal', async () => {
  server.use(
    http.get('/api/v1/gudang', () => HttpResponse.json({ data: { sudahPernahDihitung: false, produk: [{ produkId: 'AL', isi: 20 }] } })),
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true }] })),
    http.post('/api/v1/gudang/hitung-rak', () => new HttpResponse(null, { status: 503 })),
  );
  render(<MemoryRouter><AppProviders><GudangPage /></AppProviders></MemoryRouter>);
  fireEvent.change(await screen.findByLabelText('Rempah Pagi'), { target: { value: '18' } });
  fireEvent.change(screen.getByLabelText(/Alasan selisih/), { target: { value: 'Dibawa ke kafe' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan hitung rak' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Periksa isian.');
  expect(screen.getByLabelText('Rempah Pagi')).toHaveValue(18);
  expect(screen.getByLabelText(/Alasan selisih/)).toHaveValue('Dibawa ke kafe');
});
describe('keadaan stok gudang', () => {
  function renderGudangWith(saranProduk, gudangProduk) {
    server.use(
      http.get('/api/v1/gudang', () => HttpResponse.json({ data: { sudahPernahDihitung: true, hitungTerakhir: '2026-12-14T09:00:00Z', produk: gudangProduk } })),
      http.get('/api/v1/produk', () => HttpResponse.json({ data: [
        { id: 'AA', nama: 'Produk Aman', jenis: 'sachet', aktif: true },
        { id: 'BB', nama: 'Produk Belum Hitung', jenis: 'sachet', aktif: true },
        { id: 'CC', nama: 'Produk Kosong', jenis: 'sachet', aktif: true },
      ] })),
      http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { produk: saranProduk } })),
    );
    render(<MemoryRouter><AppProviders><GudangPage /></AppProviders></MemoryRouter>);
  }
  it('labels unknown stock differently from safe stock', async () => {
    renderGudangWith(
      [{ produkId: 'AA', status: 'aman' }, { produkId: 'BB', status: 'belum-hitung' }],
      [{ produkId: 'AA', isi: 900, cukupHari: 30 }],
    );
    const safeRow = (await screen.findByText('Produk Aman')).closest('tr');
    const unknownRow = screen.getByText('Produk Belum Hitung').closest('tr');
    expect(within(safeRow).getByText('Aman')).toBeInTheDocument();
    expect(within(unknownRow).queryByText('Aman')).not.toBeInTheDocument();
    expect(within(unknownRow).getByText('Isi gudang belum dihitung')).toBeInTheDocument();
  });
  it('shows zero stock as 0 and unknown stock as a dash', async () => {
    renderGudangWith(
      [{ produkId: 'CC', status: 'segera' }, { produkId: 'BB', status: 'belum-hitung' }],
      [{ produkId: 'CC', isi: 0, cukupHari: 0 }],
    );
    const zeroRow = (await screen.findByText('Produk Kosong')).closest('tr');
    const unknownRow = screen.getByText('Produk Belum Hitung').closest('tr');
    expect(within(zeroRow).getAllByRole('cell')[1]).toHaveTextContent(/^0$/);
    expect(within(unknownRow).getAllByRole('cell')[1]).toHaveTextContent(/^–$/);
  });
});
