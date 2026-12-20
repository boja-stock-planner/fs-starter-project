import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { CatatanPage } from './CatatanPage.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); server.resetHandlers(); });
afterAll(() => server.close());
it('menampilkan catatan dan menyaring berdasarkan bagian', async () => {
  let bagian;
  server.use(http.get('/api/v1/catatan', ({ request }) => {
    bagian = new URL(request.url).searchParams.get('bagian');
    return HttpResponse.json({ data: [{ id: 1, waktu: '2026-12-16T02:00:00Z', bagian: 'Pesanan', aksi: 'Pesanan dikoreksi', ringkas: 'No. 031 · Rempah 10 → 5', alasan: 'Salah ketik', oleh: 'admin' }], meta: { page: 1, limit: 20, total: 1 } });
  }));
  render(<MemoryRouter><AppProviders><CatatanPage /></AppProviders></MemoryRouter>);
  expect((await screen.findAllByText('No. 031 · Rempah 10 → 5')).length).toBeGreaterThan(0);
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Pesanan' } });
  await waitFor(() => expect(bagian).toBe('Pesanan'));
  expect(screen.getByText(/09.00 WIB/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Produksi' }));
  await waitFor(() => expect(bagian).toBe('Produksi'));
  expect(screen.getByRole('button', { name: 'Produksi' })).toHaveAttribute('aria-pressed', 'true');
});
