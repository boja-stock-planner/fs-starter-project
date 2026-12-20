import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { masterMocks } from './master.mocks.js';
import { DaftarPanel, ResepPanel } from './MasterTabs.jsx';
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
describe('master', () => {
  it('shows products and pemesan from the API', async () => {
    renderPanel(<DaftarPanel />);
    expect(await screen.findByText('Rempah Pagi')).toBeInTheDocument();
    expect(await screen.findByText('Kedai Purnama')).toBeInTheDocument();
  });
  it('submits a new product with its code and kind', async () => {
    let created;
    server.use(
      http.post('/api/v1/produk', async ({ request }) => {
        created = await request.json();
        return HttpResponse.json({ data: { id: created.id } }, { status: 201 });
      }),
    );
    renderPanel(<DaftarPanel />);
    const card = (await screen.findByRole('heading', { name: 'Produk & harga' })).closest(
      'section',
    );
    fireEvent.click(within(card).getByRole('button', { name: 'Tambah' }));
    fireEvent.change(within(card).getByLabelText('Kode'), { target: { value: 'RP' } });
    fireEvent.change(within(card).getByLabelText('Produk'), { target: { value: 'Raga Prima' } });
    fireEvent.change(within(card).getByLabelText('Unit'), { target: { value: 'kiloan' } });
    fireEvent.change(within(card).getByLabelText('Harga'), { target: { value: '3500' } });
    fireEvent.click(within(card).getByRole('button', { name: 'Simpan perubahan' }));
    await waitFor(() =>
      expect(created).toEqual({ id: 'RP', nama: 'Raga Prima', jenis: 'kiloan', harga: 3500 }),
    );
  });
  it('shows field errors when a product cannot be saved', async () => {
    server.use(
      http.post('/api/v1/produk', () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Periksa isian.',
              fields: { nama: 'Periksa isian.' },
            },
          },
          { status: 400 },
        ),
      ),
    );
    renderPanel(<DaftarPanel />);
    const card = (await screen.findByRole('heading', { name: 'Produk & harga' })).closest(
      'section',
    );
    fireEvent.click(within(card).getByRole('button', { name: 'Tambah' }));
    fireEvent.click(within(card).getByRole('button', { name: 'Simpan perubahan' }));
    expect(await within(card).findByText('Periksa isian.')).toBeInTheDocument();
  });
  it('shows the recipe and saves it with a reason', async () => {
    let saved;
    server.use(
      http.put('/api/v1/produk/:id/resep', async ({ request }) => {
        saved = await request.json();
        return HttpResponse.json({
          data: { produkId: 'AL', satuan: 'gram/sachet', bahan: [], totalGiling: 0, totalLuar: 0 },
        });
      }),
    );
    renderPanel(<ResepPanel />);
    expect(await screen.findByDisplayValue('Pinang')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Hapus baris' })[0]);
    expect(screen.queryByDisplayValue('Pinang')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Simpan resep' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Alasan/), {
      target: { value: 'Perbaiki resep' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Konfirmasi' }));
    await waitFor(() => expect(saved.alasan).toBe('Perbaiki resep'));
    expect(saved.bahan).toHaveLength(1);
  });
  it('shows recipe validation errors beside the editor', async () => {
    server.use(
      http.put('/api/v1/produk/:id/resep', () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Periksa isian.',
              fields: { bahan: 'Periksa bahan.' },
            },
          },
          { status: 400 },
        ),
      ),
    );
    renderPanel(<ResepPanel />);
    await screen.findByDisplayValue('Pinang');
    fireEvent.click(screen.getByRole('button', { name: 'Simpan resep' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Alasan/), { target: { value: 'Ubah resep' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Konfirmasi' }));
    expect(await screen.findByText('Periksa bahan.')).toBeInTheDocument();
  });
  it('reuses an existing ingredient when adding it to a recipe', async () => {
    let saved;
    server.use(
      http.get('/api/v1/bahan', () =>
        HttpResponse.json({ data: [{ id: 'bahan-jahe', nama: 'Jahe', cara: 'giling' }] }),
      ),
      http.put('/api/v1/produk/:id/resep', async ({ request }) => {
        saved = await request.json();
        return HttpResponse.json({
          data: { produkId: 'AL', satuan: 'gram/sachet', bahan: [], totalGiling: 0, totalLuar: 0 },
        });
      }),
    );
    renderPanel(<ResepPanel />);
    await screen.findByDisplayValue('Pinang');
    fireEvent.click(screen.getByRole('button', { name: 'Tambah bahan' }));
    const names = screen.getAllByLabelText('Nama bahan');
    fireEvent.change(names[names.length - 1], { target: { value: 'Jahe' } });
    const amounts = screen.getAllByLabelText('Takaran');
    fireEvent.change(amounts[amounts.length - 1], { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan resep' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Alasan/), { target: { value: 'Ubah resep' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Konfirmasi' }));
    await waitFor(() => expect(saved.bahan).toContainEqual({ bahanId: 'bahan-jahe', jumlah: 1 }));
  });  it('does not choose between ingredients with the same name', async () => {
    let sent = false;
    server.use(
      http.get('/api/v1/bahan', () => HttpResponse.json({ data: [{ id: 'a', nama: 'Jahe', cara: 'giling' }, { id: 'b', nama: 'Jahe', cara: 'luar' }] })),
      http.put('/api/v1/produk/:id/resep', () => { sent = true; return HttpResponse.json({ data: {} }); }),
    );
    renderPanel(<ResepPanel />);
    await screen.findByDisplayValue('Pinang');
    fireEvent.click(screen.getByRole('button', { name: 'Tambah bahan' }));
    const names = screen.getAllByLabelText('Nama bahan');
    fireEvent.change(names[names.length - 1], { target: { value: 'Jahe' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan resep' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Alasan/), { target: { value: 'Ubah resep' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Konfirmasi' }));
    expect(await screen.findByText('Periksa bahan.')).toBeInTheDocument();
    expect(sent).toBe(false);
  });

});

it('formats display prices and missing master fields without changing edit values', async () => {
  server.use(
    http.get('/api/v1/produk', () => HttpResponse.json({ data: [{ id: 'AL', nama: 'Harga uji', jenis: 'sachet', harga: 15000 }, { id: 'Z0', nama: 'Nol uji', jenis: 'sachet', harga: 0 }, { id: 'NN', nama: 'Kosong uji', jenis: 'sachet', harga: null }] })),
    http.get('/api/v1/pemesan', () => HttpResponse.json({ data: [{ id: 'p', nama: 'Area kosong', kode: 'P', area: null, tipe: 'mitra' }] })),
  );
  renderPanel(<DaftarPanel />);
  expect(await screen.findByText('Rp 15.000')).toBeInTheDocument();
  expect(screen.getByText('Rp 0')).toBeInTheDocument();
  expect(screen.queryByText('null')).not.toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Pemesan dapat digeser' })).toHaveAttribute('tabindex', '0');
  fireEvent.click(screen.getByRole('button', { name: 'Harga uji' }));
  expect(screen.getByLabelText('Harga')).toHaveValue('15000');
  expect(screen.getByRole('button', { name: 'Simpan perubahan' })).toHaveClass('button-primary');
});
