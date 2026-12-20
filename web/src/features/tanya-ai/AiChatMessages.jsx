import { useEffect, useRef } from 'react';
import { Icon } from '../../shared/ui/Icon.jsx';
import { INTENT_LABELS, TANYA_AI_COPY } from './tanya-ai.copy.js';

function buildFooterText(message) {
  const hasSources = Array.isArray(message.sumber) && message.sumber.length > 0;
  if (!hasSources) return TANYA_AI_COPY.aiDisclaimer;
  return `${TANYA_AI_COPY.aiDisclaimer} ${TANYA_AI_COPY.sourcePrefix}: ${message.sumber.join(', ')}.`;
}

function getErrorMessage(mutation) {
  return mutation.error?.response?.data?.error?.message ?? TANYA_AI_COPY.error;
}

function shouldDisplayFailedQuestion(messages, mutation) {
  const failedQuestion = mutation.variables?.pertanyaan;
  if (!mutation.isError || !failedQuestion) return false;
  const lastQuestion = messages[messages.length - 1]?.pertanyaan;
  return failedQuestion !== lastQuestion || !mutation.variables?.intent;
}

function useScrollToBottom(endRef, scrollKey) {
  useEffect(() => {
    const marker = endRef.current;
    if (!marker) return;
    if (typeof marker.scrollIntoView === 'function') {
      marker.scrollIntoView({ block: 'end' });
    }
    const container = marker.closest('.ai-body');
    if (container) container.scrollTop = container.scrollHeight;
  }, [endRef, scrollKey]);
}

export function AiGreetingBubble() {
  return (
    <div className="msg-ai">
      <span>{TANYA_AI_COPY.greeting}</span>
    </div>
  );
}

export function AiAnswerBubble({ message }) {
  const intentLabel = message.intent ? (INTENT_LABELS[message.intent] ?? message.intent) : null;
  return (
    <div className="msg-ai">
      {intentLabel && (
        <span className="cls">
          <Icon name="pulse" />
          {TANYA_AI_COPY.classificationPrefix}: {intentLabel}
        </span>
      )}
      <p className="ai-text">{message.jawaban}</p>
      <span className="foot">
        <Icon name="spark" />
        <span>{buildFooterText(message)}</span>
      </span>
    </div>
  );
}

function AiTypingBubble({ question }) {
  return (
    <div className="ai-exchange">
      <p className="msg-user">{question}</p>
      <div className="msg-ai">
        <span className="typing" aria-hidden="true"><i /><i /><i /></span>
        <span className="muted small">{TANYA_AI_COPY.typing}</span>
      </div>
    </div>
  );
}

function AiErrorBubble({ mutation, onRetry, showQuestion }) {
  const errorMessage = getErrorMessage(mutation);
  const failedQuestion = mutation.variables?.pertanyaan;
  return (
    <div className="ai-exchange">
      {showQuestion && <p className="msg-user">{failedQuestion}</p>}
      <div className="msg-ai err" role="alert">
        <b>{errorMessage}</b>
        <div>
          <button
            className="btn sm"
            type="button"
            onClick={() => onRetry(mutation.variables.pertanyaan, mutation.variables.intent)}
          >
            {TANYA_AI_COPY.action}
          </button>
        </div>
      </div>
    </div>
  );
}

function AiClarificationChoices({ message, disabled, onClarify }) {
  if (message.status !== 'tanya_balik' || !message.pilihan?.length) return null;
  return (
    <div className="ai-clarify">
      {message.pilihan.map((pilihan) => {
        const isIntent = Boolean(INTENT_LABELS[pilihan]);
        const nextQuestion = isIntent ? message.pertanyaan : `${message.pertanyaan} ${pilihan}`;
        const nextIntent = isIntent ? pilihan : undefined;
        return (
          <button
            type="button"
            key={pilihan}
            disabled={disabled}
            onClick={() => onClarify(nextQuestion, nextIntent)}
          >
            {INTENT_LABELS[pilihan] ?? pilihan}
          </button>
        );
      })}
    </div>
  );
}

const ALLOWED_PROPOSAL_STATUS = new Set(['ok', 'template']);

function isValidProposalAmount(usulan) {
  if (!Number.isFinite(usulan?.jumlah) || usulan.jumlah <= 0) return false;
  return usulan.unit === 'pcs' || usulan.unit === 'kg';
}

function isValidProductionProposal(message) {
  const usulan = message?.usulan;
  if (!ALLOWED_PROPOSAL_STATUS.has(message?.status) || usulan?.jenis !== 'hitung_produksi') return false;
  if (typeof usulan.produkId !== 'string' || !usulan.produkId.trim()) return false;
  return isValidProposalAmount(usulan);
}

function AiProposalAction({ message, draftKey, saved, disabled, onReviewProposal }) {
  if (!isValidProductionProposal(message)) return null;
  if (saved) {
    return (
      <div className="ai-proposal-done" role="status">
        <Icon name="check" />
        <span>{TANYA_AI_COPY.proposalSavedPrefix} · {saved.kode}</span>
      </div>
    );
  }
  if (!onReviewProposal) return null;
  return (
    <div className="ai-proposal-action">
      <button type="button" className="btn sm primary" disabled={disabled} onClick={() => onReviewProposal(message.usulan, draftKey)}>
        <Icon name="cal" />
        {TANYA_AI_COPY.reviewPlan}
      </button>
    </div>
  );
}

export function AiChatMessages({ messages, mutation, onAsk, onReviewProposal, savedProposals }) {
  const endRef = useRef(null);
  const showFailedQuestion = shouldDisplayFailedQuestion(messages, mutation);
  const scrollKey = `${messages.length}-${mutation.isPending}-${mutation.isError}`;
  useScrollToBottom(endRef, scrollKey);
  const hasContent = messages.length > 0 || mutation.isPending || mutation.isError;
  return (
    <div className="ai-messages" aria-live="polite">
      {!hasContent && <AiGreetingBubble />}
      {messages.map((message, index) => {
        const draftKey = message.draftKey ?? message.id ?? `live-${index}`;
        return (
          <div className="ai-exchange" key={`${index}-${message.pertanyaan}`}>
            <p className="msg-user">{message.pertanyaan}</p>
            <AiAnswerBubble message={message} />
            <AiProposalAction message={message} draftKey={draftKey} saved={savedProposals?.[draftKey]} disabled={mutation.isPending} onReviewProposal={onReviewProposal} />
            <AiClarificationChoices message={message} disabled={mutation.isPending} onClarify={onAsk} />
          </div>
        );
      })}
      {mutation.isPending && <AiTypingBubble question={mutation.variables?.pertanyaan} />}
      {mutation.isError && (
        <AiErrorBubble mutation={mutation} onRetry={onAsk} showQuestion={showFailedQuestion} />
      )}
      <div ref={endRef} aria-hidden="true" />
    </div>
  );
}
