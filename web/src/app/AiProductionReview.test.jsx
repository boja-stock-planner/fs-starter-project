import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from './providers.jsx';
import { server } from '../test/server.js';
import { AiProductionReview } from './AiProductionReview.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); localStorage.clear(); server.resetHandlers(); vi.restoreAllMocks(); });
afterAll(() => server.close());

it('previews and only saves a proposed production after confirmation', async () => {
  let saved = 0;
  server.use(
    http.post('/api/v1/hitung-produksi', () => HttpResponse.json({ data: { jadwal: { mulai: '2026-12-21', selesai: '2026-12-25' } } })),
    http.post('/api/v1/produksi', () => { saved += 1; return HttpResponse.json({ data: { kode: 'PR-TEST' } }, { status: 201 }); }),
  );
  render(<MemoryRouter><AppProviders><AiProductionReview proposal={{ produkId: 'RP', jumlah: 1000, unit: 'pcs' }} onClose={() => {}} /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('2026-12-25')).toBeInTheDocument();
  expect(saved).toBe(0);
  fireEvent.click(screen.getByRole('button', { name: 'Simpan rencana' }));
  expect(await screen.findByText(/PR-TEST/)).toBeInTheDocument();
  expect(saved).toBe(1);
});

it('invalidates previous preview on edit until recalculated and uses a new key after edit', async () => {
  const hitungBodies = [];
  const savedRequests = [];
  server.use(
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'RP', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true }] })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { produk: [] } })),
    http.post('/api/v1/hitung-produksi', async ({ request }) => {
      const body = await request.json();
      hitungBodies.push(body);
      const qty = body.sachet[0]?.qty ?? 0;
      return HttpResponse.json({
        data: {
          totalSachet: qty,
          giling: [{ nama: 'Jahe merah', mentahKg: 6.7, bubukKg: 6 }],
          luar: [],
          kemasan: [{ nama: 'Sachet', jumlah: qty }],
          jadwal: { hariGiling: 1, hariKemas: 2, mulai: body.mulai ?? '2026-12-21', selesai: qty === 2000 ? '2026-12-28' : '2026-12-25' },
          peringatan: [],
        },
      });
    }),
    http.post('/api/v1/produksi', async ({ request }) => {
      savedRequests.push({ body: await request.json(), key: request.headers.get('Idempotency-Key') });
      return HttpResponse.json({ data: { kode: 'PR-2612-2' } }, { status: 201 });
    }),
  );
  render(<MemoryRouter><AppProviders><AiProductionReview proposal={{ produkId: 'RP', jumlah: 1000, unit: 'pcs' }} onClose={() => {}} /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('2026-12-25')).toBeInTheDocument();
  expect(screen.getByText('Jahe merah')).toBeInTheDocument();
  expect(screen.getByText(/stok gudang baru bertambah setelah produksi ditandai selesai/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Ubah' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Batal' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Ubah' }));
  expect(screen.getByRole('button', { name: 'Simpan rencana' })).toBeDisabled();
  expect(screen.queryByText('2026-12-25')).not.toBeInTheDocument();

  fireEvent.change(await screen.findByLabelText('Jumlah sachet'), { target: { value: '2000' } });
  fireEvent.change(screen.getByLabelText('Tanggal mulai'), { target: { value: '2026-12-24' } });
  expect(screen.getByRole('button', { name: 'Simpan rencana' })).toBeDisabled();

  fireEvent.click(screen.getByRole('button', { name: 'Hitung ulang' }));
  expect(await screen.findByText('2026-12-28')).toBeInTheDocument();
  expect(hitungBodies.at(-1)).toEqual({ mulai: '2026-12-24', sachet: [{ produkId: 'RP', qty: 2000 }], kiloan: [] });
  expect(screen.getByRole('button', { name: 'Simpan rencana' })).toBeEnabled();

  fireEvent.click(screen.getByRole('button', { name: 'Simpan rencana' }));
  expect(await screen.findByText(/PR-2612-2/)).toBeInTheDocument();
  expect(savedRequests).toHaveLength(1);
  expect(savedRequests[0].body).toEqual({ mulai: '2026-12-24', baris: [{ produkId: 'RP', rencana: 2000 }] });
  expect(screen.getByRole('link', { name: /Produksi/i })).toHaveAttribute('href', '/produksi');
});

it('prevents duplicate POST calls on synchronous double-click', async () => {
  let calls = 0;
  let finish;
  server.use(
    http.post('/api/v1/hitung-produksi', () => HttpResponse.json({ data: { jadwal: { mulai: '2026-12-21', selesai: '2026-12-25' } } })),
    http.post('/api/v1/produksi', () => {
      calls += 1;
      return new Promise((resolve) => {
        finish = () => resolve(HttpResponse.json({ data: { kode: 'PR-DBL' } }, { status: 201 }));
      });
    }),
  );
  render(<MemoryRouter><AppProviders><AiProductionReview proposal={{ produkId: 'RP', jumlah: 1000, unit: 'pcs' }} onClose={() => {}} /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('2026-12-25')).toBeInTheDocument();
  const saveButton = screen.getByRole('button', { name: 'Simpan rencana' });
  fireEvent.click(saveButton);
  fireEvent.click(saveButton);
  await waitFor(() => expect(calls).toBe(1));
  finish();
  expect(await screen.findByText(/PR-DBL/)).toBeInTheDocument();
  expect(calls).toBe(1);
});

it('reuses the same Idempotency-Key on retry after failure, rotates on edit, and preserves draft on conflict', async () => {
  const keys = [];
  let attempt = 0;
  server.use(
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'RP', nama: 'Rempah Pagi', jenis: 'sachet', aktif: true }] })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { produk: [] } })),
    http.post('/api/v1/hitung-produksi', async ({ request }) => {
      const body = await request.json();
      return HttpResponse.json({ data: { jadwal: { mulai: body.mulai ?? '2026-12-21', selesai: '2026-12-25' } } });
    }),
    http.post('/api/v1/produksi', async ({ request }) => {
      attempt += 1;
      keys.push(request.headers.get('Idempotency-Key'));
      if (attempt === 1) return HttpResponse.json({ error: { message: 'Koneksi terputus saat menyimpan.' } }, { status: 500 });
      if (attempt === 2) return HttpResponse.json({ error: { message: 'Kunci permintaan sudah dipakai untuk rencana berbeda.' } }, { status: 409 });
      return HttpResponse.json({ data: { kode: 'PR-RETRY' } }, { status: 201 });
    }),
  );
  render(<MemoryRouter><AppProviders><AiProductionReview proposal={{ draftKey: 'msg-retry', produkId: 'RP', jumlah: 1000, unit: 'pcs' }} onClose={() => {}} /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('2026-12-25')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Simpan rencana' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Koneksi terputus saat menyimpan.');

  fireEvent.click(screen.getByRole('button', { name: 'Simpan rencana' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Kunci permintaan sudah dipakai untuk rencana berbeda.');
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBe(keys[0]);

  fireEvent.click(screen.getByRole('button', { name: 'Ubah' }));
  fireEvent.change(await screen.findByLabelText('Jumlah sachet'), { target: { value: '1500' } });
  fireEvent.click(screen.getByRole('button', { name: 'Hitung ulang' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Simpan rencana' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Simpan rencana' }));
  expect(await screen.findByText(/PR-RETRY/)).toBeInTheDocument();
  expect(keys[2]).toBeTruthy();
  expect(keys[2]).not.toBe(keys[1]);
});

it('invalidates owner caches and notifies onSaved after saving', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
  const onSaved = vi.fn();
  server.use(
    http.post('/api/v1/hitung-produksi', () => HttpResponse.json({ data: { jadwal: { mulai: '2026-12-21', selesai: '2026-12-25' } } })),
    http.post('/api/v1/produksi', () => HttpResponse.json({ data: { id: 'p-1', kode: 'PR-CACHE', selesai: '2026-12-25' } }, { status: 201 })),
  );
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AiProductionReview proposal={{ draftKey: 'msg-cache', produkId: 'RP', jumlah: 1000, unit: 'pcs' }} onClose={() => {}} onSaved={onSaved} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByText('2026-12-25')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Simpan rencana' }));
  expect(await screen.findByText(/PR-CACHE/)).toBeInTheDocument();
  expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ kode: 'PR-CACHE' }));
  const invalidatedKeys = invalidateSpy.mock.calls.map(([arg]) => arg?.queryKey?.[0]);
  expect(invalidatedKeys).toEqual(expect.arrayContaining(['produksi', 'kalender-produksi', 'kalender', 'saran-produksi']));
});
