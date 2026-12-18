import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CaraPage } from '../features/cara/CaraPage.jsx';
import { BerandaPage } from '../features/beranda/BerandaPage.jsx';
import { TanyaAiPanel } from '../features/tanya-ai/TanyaAiPanel.jsx';

afterEach(cleanup);
describe('kit fitur', () => {
  it('shows the truthful introduction and all eight tasks in Cara mencoba', () => {
    render(<MemoryRouter><CaraPage /></MemoryRouter>);
    expect(screen.getByText('Ini aplikasi contoh dengan data sintetis. Perubahan angka dasar tersimpan.')).toBeInTheDocument();
    expect(screen.getByText(/T1\. Lihat apa yang harus dibuat minggu ini/)).toBeInTheDocument();
    expect(screen.getByText(/T8\. Jalankan produksi sampai selesai/)).toBeInTheDocument();
  });
  it('shows named sections while the Beranda feature is being built', () => {
    render(<MemoryRouter><BerandaPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Perlu dibuat' })).toBeInTheDocument();
    expect(screen.getAllByText('Bagian ini sedang dibangun.').length).toBeGreaterThan(1);
  });
  it('opens the Tanya AI drawer', () => {
    render(<TanyaAiPanel />);
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    expect(screen.getByRole('dialog', { name: 'Tanya AI' })).toBeInTheDocument();
  });
});
