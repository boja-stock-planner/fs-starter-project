import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { PesananPage } from './PesananPage.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); server.resetHandlers(); });
afterAll(() => server.close());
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
