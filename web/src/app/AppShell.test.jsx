import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { server } from '../test/server.js';
import { AppShell } from './AppShell.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

function renderShell(initialEntries = ['/']) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={initialEntries}>
        <AppShell />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AppShell', () => {
  it('renders all menu labels and marks the current page', () => {
    const { container } = renderShell(['/pengaturan']);
    const primary = within(container.querySelector('#topNav'));
    fireEvent.click(screen.getByText('A'));
    const secondary = within(screen.getByRole('navigation', { name: 'Menu lainnya' }));
    for (const label of [
      'Beranda',
      'Pesanan',
      'Produksi',
      'Isi gudang',
      'Laporan',
    ])
      expect(primary.getByRole('link', { name: label })).toBeInTheDocument();
    const settings = secondary.getByRole('link', { name: 'Pengaturan' });
    expect(settings).toHaveAttribute('aria-current', 'page');
    fireEvent.click(settings);
    expect(screen.getByLabelText('Menu akun').closest('details')).not.toHaveAttribute('open');
    expect(container.querySelector('#sideNav')).not.toBeInTheDocument();
    expect(
      within(container.querySelector('#bottomNav')).getByRole('link', { name: 'Isi gudang' }),
    ).toBeInTheDocument();
  });
  it('toggles and saves the theme', () => {
    renderShell();
    fireEvent.click(screen.getByRole('button', { name: 'Ganti tema gelap atau terang' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('boja-theme')).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Ganti tema gelap atau terang' }));
    expect(document.documentElement.dataset.theme).toBe('light');
  });
  it('continues when localStorage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    renderShell();
    fireEvent.click(screen.getByRole('button', { name: 'Ganti tema gelap atau terang' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
  it('keeps the docked desktop AI panel open when interacting outside until closed', async () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(min-width: 1280px)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    try {
      const { container } = renderShell();
      const trigger = screen.getByRole('button', { name: 'Tanya AI' });
      trigger.focus();
      fireEvent.click(trigger);
      const dialog = await screen.findByRole('dialog');
      expect(dialog).toHaveClass('ai-dock');
      expect(screen.getByRole('textbox', { name: 'Tanya AI' })).toBeInTheDocument();
      await waitFor(() => expect(dialog).toBeInTheDocument());
      const main = container.querySelector('#page');
      fireEvent.pointerDown(main);
      fireEvent.focusIn(main);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Tutup' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(trigger).toHaveFocus();
      fireEvent.click(trigger);
      const reopened = await screen.findByRole('dialog');
      fireEvent.keyDown(reopened, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(trigger).toHaveFocus();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
  it('orchestrates AI production proposal review and marks live proposal saved without cross-feature imports', async () => {
    server.use(
      http.post('/api/v1/ai/tanya', () => HttpResponse.json({
        data: {
          id: 'ai-shell-1',
          intent: 'data_produksi',
          status: 'ok',
          jawaban: 'Rencana Rempah Pagi 1.000 sachet siap ditinjau.',
          sumber: ['saran-produksi'],
          usulan: { jenis: 'hitung_produksi', produkId: 'AL', jumlah: 1000, unit: 'pcs' },
        },
      })),
      http.post('/api/v1/hitung-produksi', () => HttpResponse.json({
        data: { jadwal: { mulai: '2026-12-21', selesai: '2026-12-25' }, giling: [], luar: [], kemasan: [], peringatan: [] },
      })),
      http.post('/api/v1/produksi', () => HttpResponse.json({
        data: { id: 'prod-1', kode: 'PR-2612-9', selesai: '2026-12-25', status: 'direncanakan' },
      }, { status: 201 })),
    );
    renderShell();
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tanya AI' }), { target: { value: 'Buat rencana produksi Rempah Pagi 1000 sachet' } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Tinjau rencana' }));
    const reviewDialog = await screen.findByRole('dialog', { name: 'Tinjau rencana produksi' });
    expect(await within(reviewDialog).findByText('2026-12-25')).toBeInTheDocument();
    fireEvent.click(within(reviewDialog).getByRole('button', { name: 'Simpan rencana' }));
    expect(await within(reviewDialog).findByText(/PR-2612-9/)).toBeInTheDocument();
    expect(within(reviewDialog).getByRole('link', { name: /Produksi/i })).toHaveAttribute('href', '/produksi');

    fireEvent.click(within(reviewDialog).getByRole('button', { name: 'Selesai' }));
    expect(await screen.findByText(/Rencana tersimpan.*PR-2612-9/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tinjau rencana' })).not.toBeInTheDocument();
  });
});
