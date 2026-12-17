import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AppShell } from './AppShell.jsx';

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  vi.restoreAllMocks();
});

describe('AppShell', () => {
  it('renders all menu labels and marks the current page', () => {
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/pengaturan']}>
          <AppShell />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const side = within(container.querySelector('#sideNav'));
    for (const label of [
      'Beranda',
      'Pesanan',
      'Produksi',
      'Isi gudang',
      'Laporan',
      'Perkiraan',
      'Hitung produksi',
      'Catatan perubahan',
      'Pengaturan',
      'Cara mencoba',
    ])
      expect(side.getByRole('link', { name: label })).toBeInTheDocument();
    expect(side.getByRole('link', { name: 'Pengaturan' })).toHaveAttribute('aria-current', 'page');
    expect(
      within(container.querySelector('#bottomNav')).getByRole('link', { name: 'Isi gudang' }),
    ).toBeInTheDocument();
  });
  it('toggles and saves the theme', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <AppShell />
        </MemoryRouter>
      </QueryClientProvider>,
    );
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
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <AppShell />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ganti tema gelap atau terang' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
