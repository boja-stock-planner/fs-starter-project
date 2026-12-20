import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CaraPage } from '../features/cara/CaraPage.jsx';
import { AppProviders } from './providers.jsx';
import { TanyaAiPanel } from '../features/tanya-ai/TanyaAiPanel.jsx';

afterEach(cleanup);
describe('kit fitur', () => {
  it('shows the truthful introduction and all eight tasks in Cara mencoba', () => {
    render(
      <MemoryRouter>
        <CaraPage />
      </MemoryRouter>,
    );
    expect(
      screen.getByText(
        'Pesanan, produksi, hitung rak, dan perubahan pengaturan yang disimpan akan tercatat. Penilaian dan catatan mencoba di halaman ini hanya bertahan selama halaman terbuka.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/T1\. Lihat apa yang harus dibuat minggu ini/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/T8\. Jalankan produksi sampai selesai/),
    ).toBeInTheDocument();
  });
  it('opens the Tanya AI drawer', () => {
    render(
      <MemoryRouter>
        <AppProviders>
          <TanyaAiPanel />
        </AppProviders>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    expect(
      screen.getByRole('dialog', { name: 'Tanya AI' }),
    ).toBeInTheDocument();
  });
});
