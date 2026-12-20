import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { KualitasPanel } from './KualitasPanel.jsx';
const { usePerkiraan } = vi.hoisted(() => ({ usePerkiraan: vi.fn() }));
vi.mock('./perkiraanApi.js', () => ({ usePerkiraan }));
afterEach(cleanup);
it('menampilkan WAPE nol dan menjelaskan metrik penggolong yang belum ada', () => {
  usePerkiraan.mockReturnValue({ data: { data: { run: { model: 'mock', wape: 0 } } } });
  render(<KualitasPanel />);
  expect(screen.getByRole('heading', { name: 'Kualitas perkiraan keseluruhan' })).toBeInTheDocument();
  expect(screen.getByText('0%')).toBeInTheDocument();
  expect(screen.getByText('Dipakai')).toHaveClass('chip', 'st-aman');
  expect(screen.getByRole('region', { name: 'Kualitas perkiraan dapat digeser' })).toHaveAttribute('tabindex', '0');
  expect(screen.getByText(/F1 dari data uji belum tersedia/)).toBeInTheDocument();
});
it('menampilkan Belum tersedia saat WAPE kosong dan tidak mengarang nilai saat belum ada hasil', () => {
  usePerkiraan.mockReturnValue({ data: { data: { run: { model: 'holt', wape: null } } } });
  render(<KualitasPanel />);
  expect(screen.getByText('Belum tersedia')).toBeInTheDocument();
  cleanup();
  usePerkiraan.mockReturnValue({ data: { data: { run: null } } });
  render(<KualitasPanel />);
  expect(screen.getByText('Belum ada hasil perkiraan untuk dinilai.')).toBeInTheDocument();
});
