import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../test/server.js';
import { AppRouter } from './router.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); server.resetHandlers(); });
afterAll(() => server.close());

it('shows the MVP settings tab sections', async () => {
  server.use(
    http.get('/api/v1/auth/saya', () => HttpResponse.json({ data: { id: 'admin', username: 'admin', role: 'admin' } })),
    http.get('/api/v1/pengaturan', () => HttpResponse.json({ data: { hariKerja: [], libur: [] } })),
    http.get('/api/v1/pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/perkiraan', () => HttpResponse.json({ data: { run: null, total: null, produk: [] }, meta: {} })),
  );
  window.history.pushState({}, '', '/pengaturan');
  render(<AppRouter />);
  fireEvent.click(await screen.findByRole('tab', { name: 'Daftar pemesan & produk' }));
  expect(screen.getByRole('heading', { name: 'Pemesan' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Resep racikan' }));
  expect(screen.getByRole('heading', { name: 'Resep racikan' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Unggah data pesanan' }));
  expect(screen.getByRole('heading', { name: 'Unggah data pesanan' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Kualitas perkiraan' }));
  expect(screen.getByRole('heading', { name: 'Kualitas perkiraan keseluruhan' })).toBeInTheDocument();
});
