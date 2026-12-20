import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { masterMocks } from './master.mocks.js';
import { DaftarPanel, ResepPanel } from './MasterTabs.jsx';
import { RecipeEditor } from './RecipeEditor.jsx';

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  server.use(...masterMocks);
});
afterEach(() => {
  cleanup();
  server.resetHandlers(...masterMocks);
});
afterAll(() => server.close());

function renderPanel(panel) {
  render(
    <MemoryRouter>
      <AppProviders>{panel}</AppProviders>
    </MemoryRouter>,
  );
}

describe('master empty states', () => {
  it('menampilkan pesan kosong saat daftar pemesan dan produk belum terisi', async () => {
    server.use(
      http.get('/api/v1/pemesan', () => HttpResponse.json({ data: [] })),
      http.get('/api/v1/produk', () => HttpResponse.json({ data: [] })),
    );
    renderPanel(<DaftarPanel />);
    expect(
      await screen.findByText('Belum ada pemesan. Klik Tambah untuk mencatat pemesan pertama.'),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Belum ada produk. Klik Tambah untuk menambahkan produk pertama.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    const kartuProduk = screen.getByRole('heading', { name: 'Produk & harga' }).closest('section');
    fireEvent.click(within(kartuProduk).getByRole('button', { name: 'Tambah' }));
    expect(within(kartuProduk).getByLabelText('Kode')).toBeInTheDocument();
  });

  it('menampilkan pesan kosong saat pemilih racikan belum memiliki produk', async () => {
    server.use(http.get('/api/v1/produk', () => HttpResponse.json({ data: [] })));
    renderPanel(<ResepPanel />);
    expect(
      await screen.findByText(
        'Belum ada produk untuk diatur resepnya. Tambahkan produk dulu di Daftar pemesan & produk.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Pilih racikan')).not.toBeInTheDocument();
  });

  it('menampilkan pesan kosong saat RecipeEditor dirender tanpa produkId', () => {
    renderPanel(<RecipeEditor produkId="" />);
    expect(
      screen.getByText(
        'Belum ada produk untuk diatur resepnya. Tambahkan produk dulu di Daftar pemesan & produk.',
      ),
    ).toBeInTheDocument();
  });

  it('menampilkan pesan kosong saat bahan resep dan katalog bahan kosong lalu membuka baris baru', async () => {
    server.use(
      http.get('/api/v1/bahan', () => HttpResponse.json({ data: [] })),
      http.get('/api/v1/produk/:id/resep', () =>
        HttpResponse.json({
          data: {
            produkId: 'AL',
            satuan: 'gram/sachet',
            bahan: [],
            totalGiling: 0,
            totalLuar: 0,
          },
        }),
      ),
    );
    renderPanel(<ResepPanel />);
    expect(
      await screen.findByText(
        'Belum ada bahan pada resep ini. Klik Tambah bahan untuk mulai mengisi.',
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Belum ada daftar bahan tersimpan. Ketik nama atau kode bahan baru.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tambah bahan' }));
    expect(screen.getByLabelText('Nama bahan')).toBeInTheDocument();
    expect(
      screen.queryByText('Belum ada bahan pada resep ini. Klik Tambah bahan untuk mulai mengisi.'),
    ).not.toBeInTheDocument();
  });
});
