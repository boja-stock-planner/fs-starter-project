import { AiAnswerBubble } from './AiChatMessages.jsx';
import { TANYA_AI_COPY } from './tanya-ai.copy.js';

export function AiHistoryPanel({ history, page, setPage }) {
  if (history.isPending) return <p>{TANYA_AI_COPY.historyLoading}</p>;
  if (history.isError) return <p role="alert">{TANYA_AI_COPY.historyError}</p>;
  const entries = history.data.data;
  if (!entries.length) return <p>{TANYA_AI_COPY.historyEmpty}</p>;

  const { limit, total } = history.data.meta;
  const hasNextPage = page * limit < total;

  return (
    <>
      <div className="ai-messages">
        {entries.map((message, index) => (
          <div className="ai-exchange" key={message.id ?? `${index}-${message.pertanyaan}`}>
            <p className="msg-user">{message.pertanyaan}</p>
            <AiAnswerBubble message={message} />
          </div>
        ))}
      </div>
      <div className="ai-history-pages">
        <button className="btn sm" type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>
          {TANYA_AI_COPY.previousPage}
        </button>
        <span className="muted small">{TANYA_AI_COPY.pagePrefix} {page}</span>
        <button className="btn sm" type="button" disabled={!hasNextPage} onClick={() => setPage(page + 1)}>
          {TANYA_AI_COPY.nextPage}
        </button>
      </div>
    </>
  );
}
