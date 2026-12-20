import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { AiQuestionProvider, useAiQuestion } from '../../shared/ui/AiQuestionContext.jsx';
import { BerandaPage } from './BerandaPage.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => server.use(
  http.get('/api/v1/laporan/ritme-produksi', () => HttpResponse.json({ data: { pilihan: [{ kali: 2, perKali: 1000, disarankan: true }] } })),
  http.get('/api/v1/produksi/kalender', () => HttpResponse.json({ data: { produksi: [], pesanan: [], prediksi: [], saran: [], libur: [] } })),
));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
it('shows advice and displays the server explanation on demand', async () => {
  server.use(
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/saran-produksi', () =>
      HttpResponse.json({
        data: {
          tanggal: '2026-12-16',
          ringkasan: '1 racikan perlu dibuat',
          produk: [
            {
              produkId: 'AL',
              nama: 'Rempah Pagi',
              status: 'perlu',
              perlu: 1500,
              alasan: { langkah: ['Angka dari server'] },
            },
          ],
        },
        meta: {},
      }),
    ),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <BerandaPage />
      </AppProviders>
    </MemoryRouter>,
  );
  expect(await screen.findByText('1 racikan perlu dibuat')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Kenapa?' }));
  expect(screen.getByText('Angka dari server')).toBeInTheDocument();
  expect(
    screen.getByRole('link', { name: 'Hitung bahan & jadwal' }),
  ).toHaveAttribute('href', '/hitung');
});

it.each([
  ['belum-hitung', 'Isi gudang belum dihitung.'],
  ['belum', 'Belum bisa diperkirakan'],
])('explains %s without suggesting a production quantity', async (status, message) => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({
      data: {
        ringkasan: '0 racikan perlu dibuat',
        produk: [{ produkId: 'AL', nama: 'Rempah Pagi', status, perlu: null, alasan: { langkah: [] } }],
      },
    })),
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <BerandaPage />
      </AppProviders>
    </MemoryRouter>,
  );
  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(screen.queryByText(/sachet/)).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Kenapa?' })).not.toBeInTheDocument();
});
it('shows an error when production advice cannot be loaded', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => new HttpResponse(null, { status: 503 })),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <BerandaPage />
      </AppProviders>
    </MemoryRouter>,
  );
  expect(await screen.findByRole('alert')).toHaveTextContent('Periksa isian.');
  expect(screen.queryByRole('heading', { name: 'Perlu dibuat' })).not.toBeInTheDocument();
});
it('shows upcoming order estimates from customer patterns', async () => {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  server.use(
    http.get('/api/v1/saran-produksi', () =>
      HttpResponse.json({
        data: { ringkasan: '0 racikan perlu dibuat', produk: [] },
        meta: {},
      }),
    ),
    http.get('/api/v1/laporan/pola-pemesan', () =>
      HttpResponse.json({
        data: [
          {
            pemesanId: '1',
            nama: 'Jambi',
            berikutnya: tomorrow,
            pola: 'teratur',
          },
        ],
      }),
    ),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <BerandaPage />
      </AppProviders>
    </MemoryRouter>,
  );
  expect(await screen.findByText('Jambi')).toBeInTheDocument();
});
it('separates production priorities from products that are already safe', async () => {
  server.use(
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: {
      ringkasan: '1 racikan perlu dibuat',
      produk: [
        { produkId: 'AL', nama: 'Prioritas', status: 'perlu', perlu: 500, alasan: { langkah: [] } },
        { produkId: 'BB', nama: 'Stok aman', status: 'aman', perlu: 0, alasan: { langkah: [] } },
      ],
    } })),
  );
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  const priority = await screen.findByRole('region', { name: 'Perlu dibuat' });
  const safe = screen.getByRole('region', { name: 'Aman' });
  expect(within(priority).getByText('Prioritas')).toBeInTheDocument();
  expect(within(priority).queryByText('Stok aman')).not.toBeInTheDocument();
  expect(within(safe).getByText('Stok aman')).toBeInTheDocument();
});
it('does not describe products without stock counts as safe', async () => {
  server.use(http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })), http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { ringkasan: 'Belum dihitung', produk: [{ produkId: 'X', nama: 'Racikan belum dihitung', status: 'belum-hitung', alasan: { langkah: [] } }] } })));
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('Racikan belum dihitung')).toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Aman' })).queryByText('Racikan belum dihitung')).not.toBeInTheDocument();
});
it('shows recommended production rhythm from order history', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { ringkasan: 'Aman', produk: [] } })),
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
  );
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  expect(await screen.findAllByText('2× sebulan')).toHaveLength(2);
});
it('shows the next customer estimate in the KPI', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { tanggal: '2026-12-16', ringkasan: 'Aman', produk: [] } })),
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [{ pemesanId: '1', nama: 'Jambi', berikutnya: '2026-12-17' }] })),
  );
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  expect(await screen.findByText('Jambi, perkiraan')).toBeInTheDocument();
});

function AiQuestionProbe() {
  const assistant = useAiQuestion();
  return <p>{assistant.question?.text}</p>;
}
it('offers a contextual AI question in the explanation', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { ringkasan: 'Perlu dibuat', produk: [{ produkId: 'AL', nama: 'Rempah Pagi', status: 'perlu', perlu: 500, alasan: { langkah: ['Dari server'] } }] } })),
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
  );
  render(<MemoryRouter><AppProviders><AiQuestionProvider><BerandaPage /><AiQuestionProbe /></AiQuestionProvider></AppProviders></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Kenapa?' }));
  fireEvent.click(screen.getByRole('button', { name: 'Tanya AI soal ini' }));
  expect(screen.getByText('Kenapa Rempah Pagi harus dibuat 500 sachet?')).toBeInTheDocument();
});
it('does not present a partial forecast as a total', async () => {
  server.use(
    http.get('/api/v1/saran-produksi', () => HttpResponse.json({ data: { ringkasan: 'Perkiraan belum lengkap', produk: [
      { produkId: 'AL', nama: 'Satu', status: 'aman', perlu: 0, alasan: { perkiraan: 500, langkah: [] } },
      { produkId: 'BB', nama: 'Dua', status: 'belum', perlu: null, alasan: { perkiraan: null, langkah: [] } },
    ] } })),
    http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({ data: [] })),
  );
  render(<MemoryRouter><AppProviders><BerandaPage /></AppProviders></MemoryRouter>);
  await screen.findByText('Perkiraan belum lengkap');
  expect(screen.queryByText('500')).not.toBeInTheDocument();
});
