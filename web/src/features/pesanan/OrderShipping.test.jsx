import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { OrderForm } from './OrderForm.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); server.resetHandlers(); });
afterAll(() => server.close());
function renderOrder() {
  server.use(
    http.get('/api/v1/pemesan', () => HttpResponse.json({ data: [{ id: 'pemesan', nama: 'Mitra', aktif: true }] })),
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'AL', nama: 'Rempah', jenis: 'sachet', harga: 100, aktif: true }] })),
  );
  render(<MemoryRouter><AppProviders><OrderForm onSaved={() => {}} /></AppProviders></MemoryRouter>);
}
async function fillOrder() {
  fireEvent.change(await screen.findByLabelText('Pemesan'), { target: { value: 'pemesan' } });
  fireEvent.change(screen.getByLabelText('Tanggal pesan'), { target: { value: '2026-12-20' } });
  fireEvent.change(screen.getByLabelText('Jumlah Rempah'), { target: { value: '1000' } });
}
it('checks rates only when requested and saves the selected amount', async () => {
  let submitted, beratCalls = 0, quoteCalls = 0;
  server.use(
    http.post('/api/v1/ongkir/berat', async ({ request }) => { beratCalls += 1; expect(await request.json()).toEqual({ baris: [{ produkId: 'AL', qty: 1000 }] }); return HttpResponse.json({ data: { beratGram: 12000 } }); }),
    http.get('/api/v1/ongkir', ({ request }) => { quoteCalls += 1; expect(new URL(request.url).searchParams.get('beratGram')).toBe('12000'); return HttpResponse.json({ data: { pilihan: [{ kurir: 'jne', layanan: 'REG', nama: 'JNE REG', biaya: 204000, estimasi: '2–3 hari' }] } }); }),
    http.post('/api/v1/pesanan', async ({ request }) => { submitted = await request.json(); return HttpResponse.json({ data: {} }, { status: 201 }); }),
  );
  renderOrder();
  expect(await screen.findByRole('button', { name: 'Cek ongkir' })).toBeDisabled();
  await fillOrder();
  expect([beratCalls, quoteCalls]).toEqual([0, 0]);
  fireEvent.click(screen.getByRole('button', { name: 'Cek ongkir' }));
  fireEvent.click(await screen.findByRole('button', { name: /JNE REG/ }));
  expect(screen.getByLabelText('Ongkir')).toHaveValue(204000);
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pesanan' }));
  await waitFor(() => expect(submitted.ongkir).toBe(204000));
  expect([beratCalls, quoteCalls]).toEqual([1, 1]);
});

it.each([401, 429])('keeps manual shipping available when the mock provider reports %s', async (status) => {
  let submitted;
  server.use(
    http.post('/api/v1/ongkir/berat', () => HttpResponse.json({ data: { beratGram: 12000 } })),
    http.get('/api/v1/ongkir', () => HttpResponse.json({ error: { code: 'EXT_API_ERROR', message: 'Tarif kurir sedang tidak bisa diambil. Isi ongkir manual.', detail: { penyedia: status } } }, { status: 502 })),
    http.post('/api/v1/pesanan', async ({ request }) => { submitted = await request.json(); return HttpResponse.json({ data: {} }, { status: 201 }); }),
  );
  renderOrder();
  await fillOrder();
  fireEvent.click(screen.getByRole('button', { name: 'Cek ongkir' }));
  expect(await screen.findByText(/Isi ongkir manual/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Ongkir'), { target: { value: '30000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pesanan' }));
  await waitFor(() => expect(submitted.ongkir).toBe(30000));
});

it('hides a failed quote when the order changes', async () => {
  server.use(
    http.post('/api/v1/ongkir/berat', () => HttpResponse.json({ data: { beratGram: 12000 } })),
    http.get('/api/v1/ongkir', () => HttpResponse.json({ error: { message: 'Kota tujuan belum diatur.' } }, { status: 409 })),
  );
  renderOrder();
  await fillOrder();
  fireEvent.click(screen.getByRole('button', { name: 'Cek ongkir' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Kota tujuan belum diatur.');
  fireEvent.change(screen.getByLabelText('Jumlah Rempah'), { target: { value: '500' } });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
