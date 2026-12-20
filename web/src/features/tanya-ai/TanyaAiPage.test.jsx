import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { TanyaAiPanel } from './TanyaAiPanel.jsx';
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
it('shows sources and loads saved history after reopening the panel', async () => {
  server.use(
    http.post('/api/v1/ai/tanya', () => HttpResponse.json({ data: { intent: 'cara_sop', status: 'ok', jawaban: 'Ikuti panduan.', sumber: ['Panduan koreksi nota'] } })),
    http.get('/api/v1/ai/riwayat', () => HttpResponse.json({ data: [{ id: '1', pertanyaan: 'Cara koreksi?', intent: 'cara_sop', jawaban: 'Ikuti panduan.', sumber: ['Panduan koreksi nota'] }], meta: { page: 1, limit: 20, total: 1 } })),
  );
  render(<MemoryRouter><AppProviders><TanyaAiPanel /></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Tanya AI' }), { target: { value: 'Cara koreksi?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));
  expect(await screen.findByText(/Panduan koreksi nota/)).toBeInTheDocument();
  cleanup();
  render(<MemoryRouter><AppProviders><TanyaAiPanel /></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
  fireEvent.click(screen.getByRole('button', { name: 'Riwayat' }));
  expect(await screen.findByText('Cara koreksi?')).toBeInTheDocument();
  expect(screen.getByText(/Panduan koreksi nota/)).toBeInTheDocument();
});
it('shows an empty state when history is empty', async () => {
  server.use(http.get('/api/v1/ai/riwayat', () => HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0 } })));
  render(<MemoryRouter><AppProviders><TanyaAiPanel /></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
  fireEvent.click(screen.getByRole('button', { name: 'Riwayat' }));
  expect(await screen.findByText('Belum ada riwayat Tanya AI.')).toBeInTheDocument();
});
it('shows an error when history cannot be loaded', async () => {
  server.use(http.get('/api/v1/ai/riwayat', () => HttpResponse.json({ error: { message: 'Gagal' } }, { status: 500 })));
  render(<MemoryRouter><AppProviders><TanyaAiPanel /></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
  fireEvent.click(screen.getByRole('button', { name: 'Riwayat' }));
  expect(await screen.findByText('Riwayat Tanya AI gagal dimuat.', {}, { timeout: 10000 })).toBeInTheDocument();
});
it('sends the original question with the selected intent', async () => {
  const requests = [];
  server.use(http.post('/api/v1/ai/tanya', async ({ request }) => {
    const body = await request.json();
    requests.push(body);
    return HttpResponse.json({ data: body.intent
      ? { intent: body.intent, status: 'template', jawaban: 'Jawaban', sumber: [] }
      : { intent: null, status: 'tanya_balik', jawaban: 'Maksudnya?', pilihan: ['data_produksi', 'data_perkiraan'], sumber: [] } });
  }));
  render(<MemoryRouter><AppProviders><TanyaAiPanel /></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Tanya AI' }), { target: { value: 'Bagaimana itu?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Perkiraan pesanan' }));
  expect(await screen.findByText('Jawaban')).toBeInTheDocument();
  expect(requests).toHaveLength(2);
  expect(requests[1]).toMatchObject({ pertanyaan: 'Bagaimana itu?', intent: 'data_perkiraan' });
});
it.each([
  [
    429,
    'AI_QUOTA',
    'Tanya AI sedang tidak bisa menjawab. Kuota hari ini habis. Angka di aplikasi tetap bisa dipakai.',
  ],
  [504, 'AI_TIMEOUT', 'Jawaban terlalu lama, coba lagi.'],
])('shows an error card and retry for %s', async (status, code, message) => {
  server.use(
    http.post('/api/v1/ai/tanya', () =>
      HttpResponse.json({ error: { code, message } }, { status }),
    ),
  );
  render(
    <MemoryRouter>
      <AppProviders>
        <TanyaAiPanel />
      </AppProviders>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Tanya AI' }), {
    target: { value: 'Berapa bahan produksi?' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));
  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument();
});
it('opens a contextual question in the composer without sending it', async () => {
  const { AiQuestionProvider, useAiQuestion } = await import('../../shared/ui/AiQuestionContext.jsx');
  function ContextQuestion() {
    const assistant = useAiQuestion();
    return <button onClick={() => assistant.openQuestion('Kenapa Rempah Pagi perlu dibuat?')}>Tanya produk</button>;
  }
  render(<MemoryRouter><AppProviders><AiQuestionProvider><ContextQuestion /><TanyaAiPanel /></AiQuestionProvider></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Tanya produk' }));
  expect(await screen.findByRole('textbox', { name: 'Tanya AI' })).toHaveValue('Kenapa Rempah Pagi perlu dibuat?');
  expect(screen.getByRole('textbox', { name: 'Tanya AI' })).toHaveFocus();
});
it('shows the submitted question while the answer is still loading', async () => {
  let finish;
  server.use(http.post('/api/v1/ai/tanya', () => new Promise((resolve) => { finish = () => resolve(HttpResponse.json({ data: { status: 'ok', jawaban: 'Siap.', sumber: [] } })); })));
  render(<MemoryRouter><AppProviders><TanyaAiPanel /></AppProviders></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Tanya AI' }), { target: { value: 'Ada apa hari ini?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));
  expect(await screen.findByText('Ada apa hari ini?')).toBeInTheDocument();
  expect(screen.getByText('Menulis…')).toBeInTheDocument();
  finish();
  expect(await screen.findByText('Siap.')).toBeInTheDocument();
});
