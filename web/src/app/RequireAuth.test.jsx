import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProviders } from './providers.jsx';
import { RequireAuth } from './RequireAuth.jsx';
import { useQueryClient } from '@tanstack/react-query';
import { httpClient } from '../shared/api/httpClient.js';
import { server } from '../test/server.js';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
function Location() {
  const queryClient = useQueryClient();
  return (
    <>
      <p>{useLocation().pathname + useLocation().search}</p>
      <p>{queryClient.getQueryData(['contoh']) ? 'cache tersedia' : 'cache kosong'}</p>
    </>
  );
}
it('redirects an unauthenticated visitor back to the requested path', async () => {
  server.use(
    http.get('/api/v1/auth/saya', () =>
      HttpResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Sesi berakhir, silakan masuk lagi.' } },
        { status: 401 },
      ),
    ),
  );
  render(
    <MemoryRouter initialEntries={['/pengaturan']}>
      <AppProviders>
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/pengaturan" element={<p>Pengaturan</p>} />
          </Route>
          <Route path="/masuk" element={<Location />} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );
  expect(await screen.findByText('/masuk?lanjut=%2Fpengaturan')).toBeInTheDocument();
});

function SessionPage() {
  const queryClient = useQueryClient();
  return (
    <button
      onClick={() => {
        queryClient.setQueryData(['contoh'], 'cached');
        httpClient.get('/pengaturan').catch(() => {});
      }}
    >
      Muat ulang
    </button>
  );
}
it('redirects an expired session and clears cached queries', async () => {
  server.use(
    http.get('/api/v1/auth/saya', () => HttpResponse.json({ data: { username: 'admin' } })),
    http.get('/api/v1/pengaturan', () =>
      HttpResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Sesi berakhir, silakan masuk lagi.' } },
        { status: 401 },
      ),
    ),
  );
  render(
    <MemoryRouter initialEntries={['/pengaturan']}>
      <AppProviders>
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/pengaturan" element={<SessionPage />} />
          </Route>
          <Route path="/masuk" element={<Location />} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Muat ulang' }));
  expect(await screen.findByText('/masuk?lanjut=%2Fpengaturan')).toBeInTheDocument();
  expect((await screen.findAllByText('Sesi berakhir, silakan masuk lagi.')).length).toBeGreaterThan(
    0,
  );
  expect(screen.getByText('cache kosong')).toBeInTheDocument();
});

it('shows a connection error instead of treating the admin as logged out', async () => {
  server.use(http.get('/api/v1/auth/saya', () => HttpResponse.error()));
  render(
    <MemoryRouter initialEntries={['/pengaturan']}>
      <AppProviders>
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/pengaturan" element={<p>Pengaturan</p>} />
          </Route>
          <Route path="/masuk" element={<Location />} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );
  expect(
    await screen.findByText('Server belum bisa dihubungi. Coba lagi sebentar.'),
  ).toBeInTheDocument();
  expect(screen.queryByText('/masuk?lanjut=%2Fpengaturan')).not.toBeInTheDocument();
});
