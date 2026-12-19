import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse, delay } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { PengaturanPage } from './PengaturanPage.jsx';

const pengaturan = {
  gramPerSachet: 5,
  kemasPerHari: 2500,
  gilingKgPerHari: 30,
  susutGiling: 10,
  kirimHari: 14,
  masaSimpan: 30,
  jarakProduksi: 15,
  hariBikin: 4,
  cadangan: 10,
  hariKerja: [1, 2, 3, 4, 5, 6],
  libur: ['2026-12-25'],
};
const alamat = '/api/v1/pengaturan';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  server.resetHandlers();
});
afterAll(() => server.close());
function renderPage() {
  return render(
    <MemoryRouter>
      <AppProviders>
        <PengaturanPage />
      </AppProviders>
    </MemoryRouter>,
  );
}
function setGiling(value) {
  fireEvent.change(screen.getByLabelText(/Giling per hari/), { target: { value } });
}

describe('Pengaturan: Angka dasar', () => {
  it('shows a skeleton before rendering the nine values and example flags', async () => {
    server.use(
      http.get(alamat, async () => {
        await delay(50);
        return HttpResponse.json({ data: pengaturan });
      }),
    );
    renderPage();
    expect(screen.getByRole('status', { name: 'Memuat' })).toBeInTheDocument();
    expect(await screen.findByLabelText(/Giling per hari/)).toHaveValue('30');
    expect(screen.getAllByRole('textbox')).toHaveLength(11);
    expect(screen.getAllByText('contoh').length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText(/Libur:.*25 Des/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Simpan perubahan' })).toBeDisabled();
  });

  it('sends only changed values and the reason', async () => {
    let patch;
    server.use(
      http.get(alamat, () => HttpResponse.json({ data: pengaturan })),
      http.patch(alamat, async ({ request }) => {
        patch = await request.json();
        return HttpResponse.json({ data: { ...pengaturan, ...patch.nilai } });
      }),
    );
    renderPage();
    await screen.findByLabelText(/Giling per hari/);
    setGiling('40');
    fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Alasan/), { target: { value: 'Mesin baru' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Konfirmasi' }));
    await waitFor(() =>
      expect(patch).toEqual({ nilai: { gilingKgPerHari: 40 }, alasan: 'Mesin baru' }),
    );
    expect(await screen.findByText('Perubahan tersimpan.')).toBeInTheDocument();
  });

  it('keeps typed values and shows field errors from the server', async () => {
    server.use(
      http.get(alamat, () => HttpResponse.json({ data: pengaturan })),
      http.patch(alamat, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Periksa isian.',
              fields: { susutGiling: 'Maksimum kurang dari 100.' },
            },
          },
          { status: 400 },
        ),
      ),
    );
    renderPage();
    await screen.findByLabelText(/Susut saat giling/);
    fireEvent.change(screen.getByLabelText(/Susut saat giling/), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
    fireEvent.change(screen.getByLabelText(/Alasan/), { target: { value: 'Uji' } });
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi' }));
    expect(await screen.findByText('Maksimum kurang dari 100.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Susut saat giling/)).toHaveValue('100');
  });

  it('retries a failed load', async () => {
    let attempts = 0;
    server.use(
      http.get(alamat, () => {
        attempts++;
        return attempts === 1 ? HttpResponse.error() : HttpResponse.json({ data: pengaturan });
      }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByLabelText(/Giling per hari/)).toHaveValue('30');
  });

  it('keeps an unfinished edit when the page is reopened', async () => {
    server.use(http.get(alamat, () => HttpResponse.json({ data: pengaturan })));
    const page = renderPage();
    await screen.findByLabelText(/Giling per hari/);
    setGiling('40');
    page.unmount();
    renderPage();
    expect(await screen.findByLabelText(/Giling per hari/)).toHaveValue('40');
  });

  it('disables confirmation while saving', async () => {
    server.use(
      http.get(alamat, () => HttpResponse.json({ data: pengaturan })),
      http.patch(alamat, async () => {
        await delay(100);
        return HttpResponse.json({ data: { ...pengaturan, gilingKgPerHari: 40 } });
      }),
    );
    renderPage();
    await screen.findByLabelText(/Giling per hari/);
    setGiling('40');
    fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
    fireEvent.change(screen.getByLabelText(/Alasan/), { target: { value: 'Uji' } });
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Konfirmasi' })).toBeDisabled());
    expect(await screen.findByText('Perubahan tersimpan.')).toBeInTheDocument();
  });

  it('shows other settings tabs as placeholders', async () => {
    server.use(http.get(alamat, () => HttpResponse.json({ data: pengaturan })));
    renderPage();
    for (const label of [
      'Daftar pemesan & produk',
      'Resep racikan',
      'Unggah data pesanan',
      'Kualitas perkiraan',
    ]) {
      fireEvent.click(screen.getByRole('tab', { name: label }));
      expect(screen.getByText('Bagian ini sedang dibangun.')).toBeInTheDocument();
    }
  });
});
