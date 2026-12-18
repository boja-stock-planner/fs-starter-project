import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { server } from '../test/server.js';
import { AppRouter } from './router.jsx';
import { AppErrorBoundary } from './AppErrorBoundary.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); server.resetHandlers(); vi.restoreAllMocks(); });
afterAll(() => server.close());

describe('router', () => {
  it('shows a 404 page with a link to Beranda after login', async () => {
    server.use(http.get('/api/v1/auth/saya', () => HttpResponse.json({ data: { id: 'admin', username: 'admin', role: 'admin' } })));
    window.history.pushState({}, '', '/tidak-ada');
    render(<AppRouter />);
    expect(await screen.findByText('Halaman ini tidak ada.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ke Beranda' })).toHaveAttribute('href', '/');
  });
  it('shows the component gallery in development', async () => {
    server.use(http.get('/api/v1/auth/saya', () => HttpResponse.json({ data: { id: 'admin', username: 'admin', role: 'admin' } })));
    window.history.pushState({}, '', '/dev/komponen');
    render(<AppRouter />);
    expect(await screen.findByRole('heading', { name: 'Galeri komponen' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ganti tema gelap atau terang' })).toBeInTheDocument();
  });

  it('shows an error and reload action while the menu remains', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    function Broken() { throw new Error('broken'); }
    render(<MemoryRouter><nav>Menu</nav><AppErrorBoundary><Broken /></AppErrorBoundary></MemoryRouter>);
    expect(screen.getByText('Menu')).toBeInTheDocument();
    expect(screen.getByText('Ada yang tidak beres di halaman ini. Data tidak berubah.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Muat ulang' })).toBeInTheDocument();
  });
});
