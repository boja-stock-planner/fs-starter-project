import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { OrderFulfillment } from './OrderFulfillment.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); server.resetHandlers(); localStorage.clear(); });
afterAll(() => server.close());

const unpaidOrder = { id: 'nota-1', statusKirim: 'dikirim', statusBayar: 'belum', total: 1000, pembayaran: [] };

function renderFulfillment(pesanan = unpaidOrder) {
  return render(<MemoryRouter><AppProviders><OrderFulfillment pesanan={pesanan} initialAction="pembayaran" /></AppProviders></MemoryRouter>);
}

function fillPayment(tanggal, nominal, cara = 'transfer') {
  fireEvent.change(screen.getByLabelText('Tanggal bayar'), { target: { value: tanggal } });
  fireEvent.change(screen.getByLabelText('Nominal diterima'), { target: { value: nominal } });
  fireEvent.change(screen.getByLabelText('Cara bayar'), { target: { value: cara } });
}

it('reuses one Idempotency-Key when retrying the same payment and rotates on payload change', async () => {
  const keys = [];
  let attempt = 0;
  server.use(http.post('/api/v1/pesanan/nota-1/pembayaran', ({ request }) => {
    keys.push(request.headers.get('Idempotency-Key'));
    attempt += 1;
    if (attempt <= 2) return HttpResponse.json({ error: { message: 'Gangguan jaringan.' } }, { status: 500 });
    return HttpResponse.json({ data: { dibayar: 400, sisa: 600, statusBayar: 'sebagian' } }, { status: 201 });
  }));
  renderFulfillment();
  fillPayment('2026-12-18', '500');
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pembayaran' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Gangguan jaringan.');
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pembayaran' }));
  await waitFor(() => expect(keys).toHaveLength(2));
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBe(keys[0]);
  fireEvent.change(screen.getByLabelText('Nominal diterima'), { target: { value: '400' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pembayaran' }));
  await waitFor(() => expect(keys).toHaveLength(3));
  expect(keys[2]).toBeTruthy();
  expect(keys[2]).not.toBe(keys[0]);
});

it('creates a new Idempotency-Key for a deliberate second payment with identical values', async () => {
  const keys = [];
  server.use(http.post('/api/v1/pesanan/nota-1/pembayaran', ({ request }) => {
    keys.push(request.headers.get('Idempotency-Key'));
    return HttpResponse.json({ data: { dibayar: 300 * keys.length, sisa: 1000 - 300 * keys.length, statusBayar: 'sebagian' } }, { status: 201 });
  }));
  renderFulfillment();
  fillPayment('2026-12-18', '300');
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pembayaran' }));
  await waitFor(() => expect(keys).toHaveLength(1));
  fireEvent.click(screen.getByRole('button', { name: 'Catat bayar' }));
  fillPayment('2026-12-18', '300');
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pembayaran' }));
  await waitFor(() => expect(keys).toHaveLength(2));
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBeTruthy();
  expect(keys[1]).not.toBe(keys[0]);
});

it('restores the payment draft and idempotency key after the form is reopened', async () => {
  const keys = [];
  server.use(http.post('/api/v1/pesanan/nota-1/pembayaran', ({ request }) => {
    keys.push(request.headers.get('Idempotency-Key'));
    return HttpResponse.json({ error: { message: 'Gangguan jaringan.' } }, { status: 500 });
  }));
  const view = renderFulfillment();
  fillPayment('2026-12-18', '500');
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pembayaran' }));
  await screen.findByRole('alert');
  view.unmount();
  renderFulfillment();
  expect(screen.getByLabelText('Tanggal bayar')).toHaveValue('2026-12-18');
  expect(screen.getByLabelText('Nominal diterima')).toHaveValue(500);
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pembayaran' }));
  await waitFor(() => expect(keys).toHaveLength(2));
  expect(keys[1]).toBe(keys[0]);
});

it('allows retrying a pending payment after the order becomes paid', async () => {
  localStorage.setItem('pembayaran-draft:nota-1', JSON.stringify({ tanggal: '2026-12-18', nominal: 1000, cara: 'transfer', kunci: 'retry-key' }));
  let receivedKey;
  server.use(http.post('/api/v1/pesanan/nota-1/pembayaran', ({ request }) => {
    receivedKey = request.headers.get('Idempotency-Key');
    return HttpResponse.json({ data: { dibayar: 1000, sisa: 0, statusBayar: 'lunas' } }, { status: 201 });
  }));
  render(<MemoryRouter><AppProviders><OrderFulfillment pesanan={{ ...unpaidOrder, statusBayar: 'lunas' }} /></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Catat bayar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pembayaran' }));
  await waitFor(() => expect(receivedKey).toBe('retry-key'));
});
