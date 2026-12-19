import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Drawer } from '../../shared/ui/Drawer.jsx';
import { TANYA_AI_COPY } from './tanya-ai.copy.js';
import { useTanyaAi } from './tanya-aiApi.js';
const SUGGESTIONS = [
  'Kenapa Original harus dibuat?',
  'Racikan apa yang paling naik?',
  'Resep rendang dong',
];
const INTENT_LABELS = { data_produksi: 'Saran produksi', data_perkiraan: 'Perkiraan pesanan', data_bisnis: 'Penjualan dan tagihan', cara_sop: 'Cara dan SOP', data_resep: 'Resep', luar: 'Di luar konteks' };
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
          <p>Golongan: {message.intent}</p>
          <p>
            Hasil AI, bisa saja keliru.{' '}
            {message.sumber?.length > 0 &&
              `Angka diambil dari: ${message.sumber.join(', ')}.`}
          </p>
        </div>
      ))}
      {pending && <p>Menulis…</p>}
    </div>
  );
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
        <ChatPanel messages={messages} pending={mutation.isPending} ask={ask} />
        {mutation.isError && <AiErrorCard mutation={mutation} ask={ask} />}
        <SuggestedQuestions ask={ask} />
        <QuestionForm
          question={question}
          setQuestion={setQuestion}
          ask={ask}
          pending={mutation.isPending}
        />
      </Drawer>
    </>
  );
}
