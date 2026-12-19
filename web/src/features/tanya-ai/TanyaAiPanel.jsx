import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Drawer } from '../../shared/ui/Drawer.jsx';
import { TANYA_AI_COPY } from './tanya-ai.copy.js';
import { useAiHistory, useTanyaAi } from './tanya-aiApi.js';
const SUGGESTIONS = [
  'Kenapa Original harus dibuat?',
  'Racikan apa yang paling naik?',
  'Resep rendang dong',
];
const INTENT_LABELS = { data_produksi: 'Saran produksi', data_perkiraan: 'Perkiraan pesanan', data_bisnis: 'Penjualan dan tagihan', cara_sop: 'Cara dan SOP', data_resep: 'Resep', luar: 'Di luar konteks' };
function IntentTag({ intent }) {
  return intent ? <span>Golongan: {INTENT_LABELS[intent] ?? intent}</span> : null;
}
function ChatPanel({ messages, pending, ask }) {
  return (
    <div aria-live="polite">
      {!messages.length && (
        <p>
          Halo. Saya bisa menjelaskan angka di aplikasi ini: kenapa racikan
          perlu dibuat, perkiraan, bahan, atau pola pesanan. Saya tidak membuat
          angka sendiri.
        </p>
      )}
      {messages.map((message, index) => (
        <div key={index}>
          <p>{message.pertanyaan}</p>
          <p>{message.jawaban}</p>
          {message.status === 'tanya_balik' && message.pilihan?.map((pilihan) => (
            <button type="button" key={pilihan} disabled={pending} onClick={() => INTENT_LABELS[pilihan] ? ask(message.pertanyaan, pilihan) : ask(`${message.pertanyaan} ${pilihan}`)}>
              {INTENT_LABELS[pilihan] ?? pilihan}
            </button>
          ))}
          <IntentTag intent={message.intent} />
          <p>
            Hasil AI, bisa saja keliru.{' '}
            {message.sumber?.length > 0 &&
              `Sumber: ${message.sumber.join(', ')}.`}
          </p>
        </div>
      ))}
      {pending && <p>Menulis…</p>}
    </div>
  );
}
function HistoryPanel({ history, page, setPage }) {
  if (history.isPending) return <p>Memuat riwayat…</p>;
  if (history.isError) return <p role="alert">Riwayat Tanya AI gagal dimuat.</p>;
  if (!history.data.data.length) return <p>Belum ada riwayat Tanya AI.</p>;
  return <><ChatPanel messages={history.data.data} pending={false} ask={() => {}} /><div><button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Sebelumnya</button><span>Halaman {page}</span><button type="button" disabled={page * history.data.meta.limit >= history.data.meta.total} onClick={() => setPage(page + 1)}>Berikutnya</button></div></>;
}
function SuggestedQuestions({ ask }) {
  return (
    <div>
      {SUGGESTIONS.map((question) => (
        <button type="button" key={question} onClick={() => ask(question)}>
          {question}
        </button>
      ))}
    </div>
  );
}
function QuestionForm({ question, setQuestion, ask, pending }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        ask(question);
      }}
    >
      <input
        className="input"
        aria-label="Tanya AI"
        placeholder="Tanya soal stok, perkiraan, produksi…"
        maxLength={500}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
      />
      <button type="submit" disabled={pending}>
        Kirim
      </button>
    </form>
  );
}
function AiErrorCard({ mutation, ask }) {
  return (
    <div role="alert">
      <p>
        {mutation.error.response?.data?.error?.message ?? TANYA_AI_COPY.error}
      </p>
      <button type="button" onClick={() => ask(mutation.variables.pertanyaan, mutation.variables.intent)}>
        Coba lagi
      </button>
    </div>
  );
}
export function TanyaAiPanel() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [tab, setTab] = useState('chat');
  const [page, setPage] = useState(1);
  const history = useAiHistory(page, open && tab === 'riwayat');
  const location = useLocation();
  const mutation = useTanyaAi();
  const ask = (pertanyaan, intent) => {
    if (!pertanyaan.trim()) return;
    const halaman = location.pathname.split('/')[1] || 'beranda';
    mutation.mutate(
      { pertanyaan, halaman, ...(intent && { intent }) },
      {
        onSuccess: (answer) => {
          setMessages((previous) => [...previous, { pertanyaan, ...answer }]);
          setQuestion('');
        },
      },
    );
  };
  return (
    <>
      <button
        className="button-primary"
        type="button"
        onClick={() => setOpen(true)}
      >
        {TANYA_AI_COPY.title}
      </button>
      <Drawer
        open={open}
        title={TANYA_AI_COPY.title}
        onClose={() => setOpen(false)}
      >
        <p>
          Membaca: perkiraan, isi gudang, riwayat pesanan, dan hitungan produksi
          di aplikasi ini. Pertanyaan resep dijawab langsung oleh aplikasi.
        </p>
        <div><button type="button" aria-pressed={tab === 'chat'} onClick={() => setTab('chat')}>Percakapan</button><button type="button" aria-pressed={tab === 'riwayat'} onClick={() => setTab('riwayat')}>Riwayat</button></div>
        {tab === 'riwayat' ? <HistoryPanel history={history} page={page} setPage={setPage} /> : <>
          <ChatPanel messages={messages} pending={mutation.isPending} ask={ask} />
          {mutation.isError && <AiErrorCard mutation={mutation} ask={ask} />}
          <SuggestedQuestions ask={ask} />
          <QuestionForm
          question={question}
          setQuestion={setQuestion}
          ask={ask}
          pending={mutation.isPending}
          />
        </>}
      </Drawer>
    </>
  );
}
