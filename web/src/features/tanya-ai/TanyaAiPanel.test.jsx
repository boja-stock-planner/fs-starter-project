import { useState } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { server } from '../../test/server.js';
import { AiQuestionProvider, useAiQuestion } from '../../shared/ui/AiQuestionContext.jsx';
import { TanyaAiPanel } from './TanyaAiPanel.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

function createTestClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function renderPanel({ route = '/', client = createTestClient(), extra = null } = {}) {
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <AiQuestionProvider>
          {extra}
          <TanyaAiPanel />
        </AiQuestionProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('TanyaAiPanel behavior and UI', () => {
  it('renders greeting inside an AI bubble and restores sprite x and send icons', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    const greeting = screen.getByText(/Saya bisa menjelaskan angka di aplikasi ini/);
    expect(greeting.closest('.msg-ai')).toBeInTheDocument();
    const closeIcon = screen.getByRole('button', { name: 'Tutup' }).querySelector('use');
    const sendIcon = screen.getByRole('button', { name: 'Kirim' }).querySelector('use');
    expect(closeIcon).toHaveAttribute('href', '/icons.svg#i-x');
    expect(sendIcon).toHaveAttribute('href', '/icons.svg#i-send');
  });

  it('unifies classification badge, multiline answer text, and source footer inside one AI bubble', async () => {
    server.use(
      http.post('/api/v1/ai/tanya', () => HttpResponse.json({
        data: {
          intent: 'data_produksi',
          status: 'ok',
          jawaban: 'Baris pertama\nBaris kedua',
          sumber: ['saran-produksi', 'pengaturan'],
        },
      })),
    );
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tanya AI' }), { target: { value: 'Kenapa perlu dibuat?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));

    const answer = await screen.findByText(/Baris pertama/);
    const bubble = answer.closest('.msg-ai');
    expect(bubble).toBeInTheDocument();
    expect(answer.textContent).toBe('Baris pertama\nBaris kedua');
    expect(within(bubble).getByText(/Golongan:\s*Saran produksi/)).toBeInTheDocument();
    expect(within(bubble).getByText(/saran-produksi, pengaturan/)).toBeInTheDocument();
  });

  it('preserves user question in composer and thread on failure and allows retry', async () => {
    let attempts = 0;
    server.use(
      http.post('/api/v1/ai/tanya', async ({ request }) => {
        attempts += 1;
        const body = await request.json();
        if (attempts === 1) {
          return HttpResponse.json({ error: { code: 'AI_TIMEOUT', message: 'Jawaban terlalu lama.' } }, { status: 504 });
        }
        return HttpResponse.json({ data: { intent: 'data_produksi', status: 'ok', jawaban: `Sukses untuk: ${body.pertanyaan}`, sumber: ['saran-produksi'] } });
      }),
    );
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    const input = screen.getByRole('textbox', { name: 'Tanya AI' });
    fireEvent.change(input, { target: { value: 'Bagaimana stok minggu ini?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));

    expect(await screen.findByText('Jawaban terlalu lama.')).toBeInTheDocument();
    expect(input).toHaveValue('Bagaimana stok minggu ini?');
    expect(screen.getByText('Bagaimana stok minggu ini?')).toHaveClass('msg-user');
    fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByText('Sukses untuk: Bagaimana stok minggu ini?')).toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(attempts).toBe(2);
  });

  it('scrolls the latest reply into view when a new answer arrives', async () => {
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;
    server.use(
      http.post('/api/v1/ai/tanya', () => HttpResponse.json({ data: { intent: 'data_produksi', status: 'ok', jawaban: 'Jawaban terbaru.', sumber: [] } })),
    );
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    scrollSpy.mockClear();
    fireEvent.change(screen.getByRole('textbox', { name: 'Tanya AI' }), { target: { value: 'Ada saran?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));
    await screen.findByText('Jawaban terbaru.');
    await waitFor(() => expect(scrollSpy).toHaveBeenCalled());
  });

  it('does not render clarification buttons inside the History tab', async () => {
    server.use(
      http.get('/api/v1/ai/riwayat', () => HttpResponse.json({
        data: [{
          id: 'hist-1',
          pertanyaan: 'Bagaimana itu?',
          intent: null,
          status: 'tanya_balik',
          jawaban: 'Maksudnya yang mana?',
          pilihan: ['data_produksi', 'data_perkiraan'],
          sumber: [],
        }],
        meta: { page: 1, limit: 20, total: 1 },
      })),
    );
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    fireEvent.click(screen.getByRole('button', { name: 'Riwayat' }));
    expect(await screen.findByText('Maksudnya yang mana?')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Saran produksi' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Perkiraan pesanan' })).not.toBeInTheDocument();
  });

  it('derives suggestions from current route and cached real products without hardcoded fictional products', () => {
    const client = createTestClient();
    client.setQueryData(['saran-produksi'], {
      data: {
        produk: [
          { produkId: 'p-1', nama: 'Rempah Pagi', status: 'segera' },
          { produkId: 'p-2', nama: 'Sereh Telang', status: 'lebih' },
        ],
      },
    });
    renderPanel({ route: '/', client });
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    const suggestions = screen.getByRole('dialog').querySelector('.ai-sugg');
    expect(within(suggestions).getByText(/Rempah Pagi/)).toBeInTheDocument();
    expect(within(suggestions).queryByText(/Original/i)).not.toBeInTheDocument();
    expect(within(suggestions).queryByText(/rendang/i)).not.toBeInTheDocument();

    cleanup();
    renderPanel({ route: '/gudang', client });
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    const gudangSuggestions = screen.getByRole('dialog').querySelector('.ai-sugg');
    expect(within(gudangSuggestions).getByText(/Sereh Telang/)).toBeInTheDocument();

    cleanup();
    renderPanel({ route: '/pesanan', client: createTestClient() });
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    const fallbackSuggestions = screen.getByRole('dialog').querySelector('.ai-sugg');
    expect(within(fallbackSuggestions).getByText(/belum lunas/i)).toBeInTheDocument();
    expect(within(fallbackSuggestions).queryByText(/Original/i)).not.toBeInTheDocument();
    expect(within(fallbackSuggestions).queryByText(/rendang/i)).not.toBeInTheDocument();
  });

  it('falls back focus to the header Tanya AI button when the original opener unmounts', async () => {
    function EphemeralDrawerTrigger() {
      const assistant = useAiQuestion();
      const [visible, setVisible] = useState(true);
      if (!visible) return null;
      return (
        <button
          type="button"
          onClick={() => {
            assistant.openQuestion('Seberapa bisa dipercaya perkiraan Rempah Pagi?');
            setVisible(false);
          }}
        >
          Tanya dari drawer
        </button>
      );
    }
    renderPanel({ extra: <EphemeralDrawerTrigger /> });
    const headerTrigger = screen.getByRole('button', { name: 'Tanya AI' });
    const drawerButton = screen.getByRole('button', { name: 'Tanya dari drawer' });
    drawerButton.focus();
    fireEvent.click(drawerButton);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await waitFor(() => expect(drawerButton.isConnected).toBe(false));

    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(headerTrigger).toHaveFocus();
  });
});
