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
});

it('menyimpan hasil hitung sebagai rencana produksi', async () => {
  let submitted;
  server.use(
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'AL', nama: 'Rempah', jenis: 'sachet', aktif: true }] })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { produk: [{ produkId: 'AL', perlu: 1500 }] } })),
    http.post('/api/v1/hitung-produksi', () => HttpResponse.json({ data: { totalSachet: 1500, giling: [], luar: [], kemasan: [], jadwal: { hariGiling: 1, hariKemas: 1, mulai: '2026-12-17', selesai: '2026-12-19' }, peringatan: [], teksWa: '' } })),
    http.post('/api/v1/produksi', async ({ request }) => { submitted = { body: await request.json(), kunci: request.headers.get('Idempotency-Key') }; return HttpResponse.json({ data: { kode: 'PR-2612-1' } }, { status: 201 }); }),
  );
  render(<MemoryRouter><AppProviders><HitungPage /></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Simpan rencana' }));
  await waitFor(() => expect(submitted?.body).toEqual({ mulai: '2026-12-17', baris: [{ produkId: 'AL', rencana: 1500 }] }));
  expect(submitted.kunci).toBeTruthy();
});
