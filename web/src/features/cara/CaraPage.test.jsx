import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CaraPage } from './CaraPage.jsx';
afterEach(cleanup);
it('records task ratings and assumptions for copying', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  render(
    <MemoryRouter>
      <CaraPage />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getAllByRole('button', { name: 'Mudah' })[0]);
  fireEvent.change(screen.getAllByPlaceholderText('Catatan (opsional)')[0], {
    target: { value: 'Sudah jelas' },
  });
  fireEvent.click(screen.getAllByRole('button', { name: 'Sesuai' })[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Salin catatan' }));
  expect(writeText).toHaveBeenCalledOnce();
  expect(writeText.mock.calls[0][0]).toContain('Sudah jelas');
  expect(writeText.mock.calls[0][0]).toContain('Sesuai');
});
