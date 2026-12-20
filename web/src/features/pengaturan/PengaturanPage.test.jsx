import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PengaturanPage } from './PengaturanPage.jsx';
afterEach(cleanup);
it('membuka tab dari tautan dan mempertahankan navigasi keyboard serta pemilih seluler', () => {
  render(<MemoryRouter initialEntries={['/pengaturan?tab=unggah']}><PengaturanPage tabsContent={{ daftar: <p>Daftar nyata</p>, resep: <p>Resep nyata</p>, unggah: <p>Form unggah nyata</p>, kualitas: <p>Metrik nyata</p> }} /></MemoryRouter>);
  expect(screen.getByText('Form unggah nyata')).toBeInTheDocument();
  fireEvent.keyDown(screen.getByRole('tab', { name: 'Unggah data pesanan' }), { key: 'ArrowRight' });
  expect(screen.getByText('Metrik nyata')).toBeInTheDocument();
  fireEvent.change(screen.getByRole('combobox', { name: 'Bagian pengaturan' }), { target: { value: 'resep' } });
  expect(screen.getByText('Resep nyata')).toBeInTheDocument();
});
