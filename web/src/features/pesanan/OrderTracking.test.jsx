import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { OrderFulfillment } from './OrderFulfillment.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); server.resetHandlers(); });
afterAll(() => server.close());
it('offers an optional tracking number when marking an order shipped', async () => {
  render(<MemoryRouter><AppProviders><OrderFulfillment pesanan={{ id: 'nota', statusKirim: 'baru', statusBayar: 'lunas' }} /></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Tandai dikirim' }));
  expect(screen.getByLabelText('Nomor resi')).toBeInTheDocument();
  expect(screen.getByLabelText('Kurir resi')).toBeInTheDocument();
});
it('shows tracking and provider errors when requested', async () => {
  server.use(http.get('/api/v1/pesanan/nota/lacak', () => HttpResponse.json({ data: { status: 'dalam_perjalanan', diperbarui: '2026-12-20T01:00:00Z', riwayat: [{ waktu: '2026-12-20T01:00:00Z', lokasi: 'Padang', ket: 'Dalam perjalanan' }] } })));
  render(<MemoryRouter><AppProviders><OrderFulfillment pesanan={{ id: 'nota', statusKirim: 'dikirim', statusBayar: 'lunas', resi: 'JNE123', kurirKode: 'jne' }} /></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Cek posisi paket' }));
  expect(await screen.findByText(/Dalam perjalanan/)).toBeInTheDocument();
  server.use(http.get('/api/v1/pesanan/nota/lacak', () => HttpResponse.json({ error: { message: 'Resi tidak ditemukan.' } }, { status: 502 })));
  fireEvent.click(screen.getByRole('button', { name: 'Cek posisi paket' }));
  expect(await screen.findByText('Resi tidak ditemukan.')).toBeInTheDocument();
});
it('saves optional resi after marking the order shipped', async () => {
  let sent, saved;
  server.use(
    http.post('/api/v1/pesanan/nota/kirim', async ({ request }) => { sent = await request.json(); return HttpResponse.json({ data: { statusKirim: 'dikirim' } }); }),
    http.post('/api/v1/pesanan/nota/resi', async ({ request }) => { saved = await request.json(); return HttpResponse.json({ data: saved }); }),
  );
  render(<MemoryRouter><AppProviders><OrderFulfillment pesanan={{ id: 'nota', statusKirim: 'baru', statusBayar: 'lunas' }} /></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Tandai dikirim' }));
  fireEvent.change(screen.getByLabelText('Tanggal kirim'), { target: { value: '2026-12-20' } });
  fireEvent.change(screen.getByLabelText('Nomor resi'), { target: { value: 'JNE123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan pengiriman' }));
  await vi.waitFor(() => expect(saved).toEqual({ kurir: 'jne', resi: 'JNE123' }));
  expect(sent).toEqual({ tanggal: '2026-12-20' });
});
