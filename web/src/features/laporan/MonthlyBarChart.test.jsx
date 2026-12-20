import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MonthlyBarChart } from './MonthlyBarChart.jsx';

describe('MonthlyBarChart', () => {
  it('menjelaskan nilai kosong sebagai belum tersedia dan mempertahankan nol', () => {
    render(<MonthlyBarChart jenis="sachet" rows={[{ bulan: '2026-01', sachet: null }, { bulan: '2026-02', sachet: 0 }]} />);
    expect(screen.getByRole('img')).toHaveAccessibleDescription('2026-01: Belum tersedia; 2026-02: 0 sachet');
  });
});
