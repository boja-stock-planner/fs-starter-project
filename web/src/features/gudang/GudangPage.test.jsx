import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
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
import { GudangPage } from './GudangPage.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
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
    fireEvent.change(await screen.findByLabelText('Rempah Pagi'), {
      target: { value: '0' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan hitung rak' }));
    await waitFor(() =>
      expect(submitted).toEqual({ baris: [{ produkId: 'AL', hitungan: 0 }] }),
    );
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
  it.todo(
    'Buat Beranda `/`: tampilkan ringkasan dan daftar saran dari `GET /saran-produksi`.',
  );
  it.todo(
    'Tambahkan tombol “Kenapa?” yang menampilkan langkah alasan dan tombol menuju Hitung produksi.',
  );
  it.todo(
    'Tampilkan pesan untuk rak belum dihitung, data kurang, dan keadaan gagal; jangan hanya mengandalkan warna.',
  );
});
