import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { ProduksiPage } from './ProduksiPage.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); server.resetHandlers(); });
afterAll(() => server.close());
it('menampilkan dan mengubah rencana dengan alasan', async () => {
  let perubahan;
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', produk: [] } })),
    http.get('/api/v1/produksi', () => HttpResponse.json({ data: [{ id: 'produksi', kode: 'PR-2612-1', mulai: '2026-12-22', selesai: '2026-12-24', status: 'direncanakan', baris: [{ produkId: 'SA', nama: 'Kapulaga', rencana: 1500, jadi: null }] }] })),
    http.patch('/api/v1/produksi/produksi', async ({ request }) => { perubahan = await request.json(); return HttpResponse.json({ data: {} }); }),
  );
  render(<MemoryRouter><AppProviders><ProduksiPage /></AppProviders></MemoryRouter>);
  fireEvent.click((await screen.findAllByRole('button', { name: 'Ubah' }))[0]);
  fireEvent.change(screen.getByLabelText('Jumlah Kapulaga'), { target: { value: '1000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
  fireEvent.change(screen.getByLabelText(/Alasan/), { target: { value: 'Ubah jumlah' } });
  fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi' }));
  await waitFor(() => expect(perubahan).toEqual({ mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 1000 }], alasan: 'Ubah jumlah' }));
});
