import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { UnggahPanel } from './UnggahPanel.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
it('previews and saves a selected order file', async () => {
  const modes = [];
  server.use(
    http.post('/api/v1/unggahan', ({ request }) => {
      modes.push(new URL(request.url).searchParams.get('mode'));
      return HttpResponse.json(
        {
          data: {
            barisOk: 1,
            barisDilewati: 0,
            peringatan: [],
            produkTakDikenal: [],
            perkiraan: { status: 'selesai' },
          },
        },
        { status: 201 },
      );
    }),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <UnggahPanel />
      </AppProviders>
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Pilih file'), {
    target: { files: [new File(['a,b'], 'pesanan.csv', { type: 'text/csv' })] },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Pratinjau' }));
  await waitFor(() => expect(modes).toEqual(['pratinjau']));
  fireEvent.click(screen.getByRole('button', { name: 'Simpan' }));
  await waitFor(() => expect(modes).toEqual(['pratinjau', 'simpan']));
  expect(await screen.findByText('Dipakai')).toBeInTheDocument();
});

it('shows rejected row details and unknown products', async () => {
  server.use(
    http.post('/api/v1/unggahan', () =>
      HttpResponse.json(
        {
          data: {
            barisOk: 1,
            barisDilewati: 1,
            peringatan: [{ baris: 4, pesan: 'Produk tidak dikenal.' }],
            produkTakDikenal: [{ teks: 'Racikan asing', baris: [4], saran: null }],
            perkiraan: { status: 'belum_diperbarui' },
          },
        },
        { status: 201 },
      ),
    ),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <UnggahPanel />
      </AppProviders>
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Pilih file'), {
    target: { files: [new File(['a,b'], 'pesanan.csv', { type: 'text/csv' })] },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Pratinjau' }));
  expect(await screen.findByText(/Racikan asing/)).toBeInTheDocument();
  expect(screen.getByText(/4: Produk tidak dikenal/)).toBeInTheDocument();
  expect(screen.queryByText('Perkiraan belum diperbarui.')).not.toBeInTheDocument();
});
it('accepts a file dropped onto the upload area', async () => {
  let uploaded = false;
  server.use(
    http.post('/api/v1/unggahan', () => {
      uploaded = true;
      return HttpResponse.json(
        {
          data: {
            barisOk: 1,
            barisDilewati: 0,
            peringatan: [],
            produkTakDikenal: [],
            perkiraan: { status: 'belum_diperbarui' },
          },
        },
        { status: 201 },
      );
    }),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <UnggahPanel />
      </AppProviders>
    </MemoryRouter>,
  );
  const file = new File(['a,b'], 'pesanan.csv', { type: 'text/csv' });
  fireEvent.drop(screen.getByText('Tarik file .xlsx ke sini'), { dataTransfer: { files: [file] } });
  fireEvent.click(screen.getByRole('button', { name: 'Pratinjau' }));
  await waitFor(() => expect(uploaded).toBe(true));
});
it('shows the line and reason when the entire file is rejected', async () => {
  server.use(
    http.post('/api/v1/unggahan', () =>
      HttpResponse.json(
        {
          error: {
            code: 'UPLOAD_INVALID',
            message: 'File belum bisa dipakai.',
            detail: { galat: [{ baris: 4, pesan: 'Tanggal tidak valid.' }] },
          },
        },
        { status: 422 },
      ),
    ),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <UnggahPanel />
      </AppProviders>
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Pilih file'), {
    target: { files: [new File(['a,b'], 'pesanan.csv', { type: 'text/csv' })] },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Pratinjau' }));
  expect(await screen.findByText('4: Tanggal tidak valid.')).toBeInTheDocument();
});

it('shows that the old forecast remains when refresh fails after saving', async () => {
  server.use(http.post('/api/v1/unggahan', ({ request }) => HttpResponse.json({ data: { barisOk: 1, barisDilewati: 0, peringatan: [], produkTakDikenal: [], perkiraan: { status: new URL(request.url).searchParams.get('mode') === 'simpan' ? 'gagal' : 'belum_diperbarui' } } }, { status: 201 })));
  render(<MemoryRouter><AppProviders><UnggahPanel /></AppProviders></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Pilih file'), { target: { files: [new File(['a,b'], 'pesanan.csv', { type: 'text/csv' })] } });
  fireEvent.click(screen.getByRole('button', { name: 'Pratinjau' }));
  await screen.findAllByText(/baris diperiksa/);
  fireEvent.click(screen.getByRole('button', { name: 'Simpan' }));
  expect(await screen.findByText('Perkiraan belum diperbarui.')).toBeInTheDocument();
});
