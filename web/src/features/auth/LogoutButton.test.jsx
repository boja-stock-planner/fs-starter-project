import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { LogoutButton } from './LogoutButton.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
it('logs out and returns to the login page', async () => {
  server.use(http.post('/api/v1/auth/keluar', () => new HttpResponse(null, { status: 204 })));
  render(
    <MemoryRouter initialEntries={['/pengaturan']}>
      <AppProviders>
        <Routes>
          <Route path="/pengaturan" element={<LogoutButton />} />
          <Route path="/masuk" element={<p>Masuk kembali</p>} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Keluar' }));
  expect(await screen.findByText('Masuk kembali')).toBeInTheDocument();
});
