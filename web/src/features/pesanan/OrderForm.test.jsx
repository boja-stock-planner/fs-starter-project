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

const catalog = [
  { id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', harga: 3000, aktif: true },
  { id: 'JA', nama: 'Jahe Hangat', jenis: 'sachet', harga: 3200, aktif: true },
  { id: 'KA', nama: 'Kunyit Asam', jenis: 'sachet', harga: 3100, aktif: true },
  { id: 'KO', nama: 'Bubuk Kopi', jenis: 'kiloan', harga: 100000, aktif: true },
];
const customers = [
  { id: 'cust-a', nama: 'Mitra A', aktif: true },
  { id: 'cust-b', nama: 'Mitra B', aktif: true },
];

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function renderOrderForm() {
  server.use(
    http.get('/api/v1/pemesan', () => HttpResponse.json({ data: customers })),
    http.get('/api/v1/produk', () => HttpResponse.json({ data: catalog })),
  );
  return render(<MemoryRouter><AppProviders><OrderForm onSaved={() => {}} /></AppProviders></MemoryRouter>);
}

it('uses progressive disclosure: customer and date first, add selected products only, and live total summary', async () => {
  renderOrderForm();
  expect(await screen.findByLabelText('Pemesan')).toBeInTheDocument();
  expect(screen.getByLabelText('Tanggal pesan')).toBeInTheDocument();
  expect(screen.queryByLabelText('Jumlah Rempah Pagi')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Jumlah Jahe Hangat')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Tambah barang')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Pemesan'), { target: { value: 'cust-a' } });
  fireEvent.change(screen.getByLabelText('Tanggal pesan'), { target: { value: '2026-12-20' } });
  fireEvent.change(screen.getByLabelText('Tambah barang'), { target: { value: 'AL' } });
  fireEvent.change(screen.getByLabelText('Jumlah Rempah Pagi'), { target: { value: '10' } });
  expect(screen.queryByLabelText('Jumlah Jahe Hangat')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Diskon'), { target: { value: '5000' } });
  fireEvent.change(screen.getByLabelText('Ongkir'), { target: { value: '12000' } });
  expect(screen.getAllByText('Rp 30.000')).toHaveLength(2);
  expect(screen.getByText('Rp 37.000')).toBeInTheDocument();
});

it('ignores late suggestion A when user switches to customer B', async () => {
  const gate = deferred();
  server.use(http.get('/api/v1/pesanan/saran', async ({ request }) => {
    const pemesanId = new URL(request.url).searchParams.get('pemesanId');
    if (pemesanId === 'cust-a') await gate.promise;
    return HttpResponse.json({ data: { dasar: `saran ${pemesanId}`, baris: [{ produkId: 'AL', qty: 1500 }] } });
  }));
  renderOrderForm();
  fireEvent.change(await screen.findByLabelText('Pemesan'), { target: { value: 'cust-a' } });
  fireEvent.click(screen.getByRole('button', { name: 'Isi dari saran' }));
  fireEvent.change(screen.getByLabelText('Pemesan'), { target: { value: 'cust-b' } });
  fireEvent.change(screen.getByLabelText('Tambah barang'), { target: { value: 'JA' } });
  fireEvent.change(screen.getByLabelText('Jumlah Jahe Hangat'), { target: { value: '500' } });
  gate.resolve();
  await waitFor(() => expect(screen.getByLabelText('Jumlah Jahe Hangat')).toHaveValue(500));
  expect(screen.queryByLabelText('Jumlah Rempah Pagi')).not.toBeInTheDocument();
  expect(screen.queryByText('saran cust-a')).not.toBeInTheDocument();
});

it('ignores late suggestion when user edits products or changes date before response returns', async () => {
  const productGate = deferred();
  const dateGate = deferred();
  let calls = 0;
  server.use(http.get('/api/v1/pesanan/saran', async () => {
    calls += 1;
    if (calls === 1) await productGate.promise;
    if (calls === 2) await dateGate.promise;
    return HttpResponse.json({ data: { dasar: `saran-${calls}`, baris: [{ produkId: 'AL', qty: 2000 }] } });
  }));
  renderOrderForm();
  fireEvent.change(await screen.findByLabelText('Pemesan'), { target: { value: 'cust-a' } });
  fireEvent.change(screen.getByLabelText('Tanggal pesan'), { target: { value: '2026-12-20' } });
  fireEvent.click(screen.getByRole('button', { name: 'Isi dari saran' }));
  fireEvent.change(screen.getByLabelText('Tambah barang'), { target: { value: 'JA' } });
  fireEvent.change(screen.getByLabelText('Jumlah Jahe Hangat'), { target: { value: '750' } });
  productGate.resolve();
  await waitFor(() => expect(screen.getByLabelText('Jumlah Jahe Hangat')).toHaveValue(750));
  expect(screen.queryByText('saran-1')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Isi dari saran' }));
  fireEvent.change(screen.getByLabelText('Tanggal pesan'), { target: { value: '2026-12-21' } });
  dateGate.resolve();
  await waitFor(() => expect(screen.getByLabelText('Jumlah Jahe Hangat')).toHaveValue(750));
  expect(screen.queryByLabelText('Jumlah Rempah Pagi')).not.toBeInTheDocument();
  expect(screen.queryByText('saran-2')).not.toBeInTheDocument();
});
