import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse, delay } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { LoginPage } from './LoginPage.jsx';
import { server } from '../../test/server.js';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
function renderLogin(path = '/masuk?lanjut=%2Fpengaturan') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProviders>
        <Routes>
          <Route path="/masuk" element={<LoginPage />} />
          <Route path="/pengaturan" element={<p>Halaman pengaturan</p>} />
          <Route path="/" element={<p>Halaman beranda</p>} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );
}
function submitLogin() {
  fireEvent.change(screen.getByLabelText('Nama pengguna'), { target: { value: 'admin' } });
  fireEvent.change(screen.getByLabelText('Kata sandi'), { target: { value: 'rahasia' } });
  fireEvent.click(screen.getByRole('button', { name: 'Masuk' }));
}

describe('halaman masuk', () => {
  it('returns to the requested internal page after login', async () => {
    server.use(
      http.post('/api/v1/auth/masuk', () => HttpResponse.json({ data: { username: 'admin' } })),
    );
    renderLogin();
    submitLogin();
    expect(await screen.findByText('Halaman pengaturan')).toBeInTheDocument();
  });
  it.each(['/masuk?lanjut=https://contoh.com', '/masuk?lanjut=//contoh.com'])(
    'rejects external redirect %s',
    async (path) => {
      server.use(
        http.post('/api/v1/auth/masuk', () => HttpResponse.json({ data: { username: 'admin' } })),
      );
      renderLogin(path);
      submitLogin();
      expect(await screen.findByText('Halaman beranda')).toBeInTheDocument();
    },
  );
  it('shows server errors without clearing credentials', async () => {
    server.use(
      http.post('/api/v1/auth/masuk', () =>
        HttpResponse.json(
          { error: { code: 'UNAUTHORIZED', message: 'Username atau sandi salah.' } },
          { status: 401 },
        ),
      ),
    );
    renderLogin();
    submitLogin();
    expect(await screen.findByText('Username atau sandi salah.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nama pengguna')).toHaveValue('admin');
    expect(screen.getByLabelText('Kata sandi')).toHaveValue('rahasia');
  });
  it('disables login while the request is pending and after lockout', async () => {
    server.use(
      http.post('/api/v1/auth/masuk', async () => {
        await delay(100);
        return HttpResponse.json(
          {
            error: {
              code: 'LOGIN_LOCKED',
              message: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.',
            },
          },
          { status: 429 },
        );
      }),
    );
    renderLogin();
    submitLogin();
    expect(screen.getByRole('button', { name: 'Memproses…' })).toBeDisabled();
    expect(
      await screen.findByText('Terlalu banyak percobaan. Coba lagi dalam 15 menit.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Masuk' })).toBeDisabled());
  });
  it('allows another attempt after the server retry time', async () => {
    server.use(
      http.post('/api/v1/auth/masuk', () => HttpResponse.json(
        { error: { code: 'LOGIN_LOCKED', message: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' } },
        { status: 429, headers: { 'Retry-After': '1' } },
      )),
    );
    renderLogin();
    submitLogin();
    expect(await screen.findByText('Terlalu banyak percobaan. Coba lagi dalam 15 menit.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Masuk' })).toBeDisabled();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Masuk' })).toBeEnabled(), { timeout: 2500 });
  });

});
