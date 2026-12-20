import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { server } from '../../test/server.js';
import { AiQuestionProvider, useAiQuestion } from '../../shared/ui/AiQuestionContext.jsx';
import { TanyaAiPanel } from './TanyaAiPanel.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); server.resetHandlers(); });
afterAll(() => server.close());

function ProposalObserver() {
  const context = useAiQuestion();
  if (!context?.proposal) return null;
  return (
    <div data-testid="observed-proposal">
      <span>{context.proposal.produkId}:{context.proposal.jumlah}:{context.proposal.unit}</span>
      <button type="button" onClick={() => context.markProposalSaved(context.proposal.draftKey, { kode: 'PR-2612-7' })}>
        Tandai selesai uji
      </button>
    </div>
  );
}

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AiQuestionProvider>
          <ProposalObserver />
          <TanyaAiPanel />
        </AiQuestionProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('TanyaAiPanel production proposal CTA', () => {
  it('shows review CTA only for live valid proposals and marks it done once saved', async () => {
    server.use(
      http.post('/api/v1/ai/tanya', () => HttpResponse.json({
        data: {
          id: 'ai-live-1',
          intent: 'data_produksi',
          status: 'ok',
          jawaban: 'Usulan rencana siap ditinjau.',
          sumber: ['saran-produksi'],
          usulan: { jenis: 'hitung_produksi', produkId: 'AL', jumlah: 1500, unit: 'pcs' },
        },
      })),
    );
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tanya AI' }), { target: { value: 'Buat rencana produksi Rempah Pagi 1500 sachet' } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));

    const reviewButton = await screen.findByRole('button', { name: 'Tinjau rencana' });
    fireEvent.click(reviewButton);
    expect(screen.getByTestId('observed-proposal')).toHaveTextContent('AL:1500:pcs');

    fireEvent.click(screen.getByRole('button', { name: 'Tandai selesai uji', hidden: true }));
    expect(screen.queryByRole('button', { name: 'Tinjau rencana' })).not.toBeInTheDocument();
    expect(screen.getByText(/Rencana tersimpan.*PR-2612-7/)).toBeInTheDocument();
  });

  it('does not show review CTA for rejected, ambiguous, or non-proposal live responses', async () => {
    server.use(
      http.post('/api/v1/ai/tanya', () => HttpResponse.json({
        data: {
          id: 'ai-live-2',
          intent: 'data_produksi',
          status: 'tanya_balik',
          jawaban: 'Sebutkan jumlah.',
          sumber: [],
          usulan: { jenis: 'hitung_produksi', produkId: 'AL', jumlah: 1000, unit: 'pcs' },
        },
      })),
    );
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tanya AI' }), { target: { value: 'Buat rencana produksi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));

    expect(await screen.findByText('Sebutkan jumlah.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tinjau rencana' })).not.toBeInTheDocument();
  });

  it('never shows clickable confirmation buttons in History tab even if history contains a proposal', async () => {
    server.use(
      http.get('/api/v1/ai/riwayat', () => HttpResponse.json({
        data: [{
          id: 'hist-proposal-1',
          pertanyaan: 'Buat rencana produksi Rempah Pagi 1000 sachet',
          intent: 'data_produksi',
          status: 'ok',
          jawaban: 'Riwayat lama.',
          sumber: ['saran-produksi'],
          usulan: { jenis: 'hitung_produksi', produkId: 'AL', jumlah: 1000, unit: 'pcs' },
        }],
        meta: { page: 1, limit: 20, total: 1 },
      })),
    );
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Tanya AI' }));
    fireEvent.click(screen.getByRole('button', { name: 'Riwayat' }));

    expect(await screen.findByText('Riwayat lama.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tinjau rencana' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Simpan rencana' })).not.toBeInTheDocument();
  });
});
