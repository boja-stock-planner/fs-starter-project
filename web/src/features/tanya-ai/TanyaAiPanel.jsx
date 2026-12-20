import './tanya-ai.css';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Icon } from '../../shared/ui/Icon.jsx';
import { Dialog, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogClose } from '../../shared/ui/dialog.jsx';
import { useAiQuestion } from '../../shared/ui/AiQuestionContext.jsx';
import { TANYA_AI_COPY } from './tanya-ai.copy.js';
import { useAiHistory, useTanyaAi } from './tanya-aiApi.js';
import { useAiSuggestions } from './aiSuggestions.js';
import { AiChatMessages } from './AiChatMessages.jsx';
import { AiHistoryPanel } from './AiHistoryPanel.jsx';
import { AiQuestionForm, AiSuggestedQuestions } from './AiComposer.jsx';

function canRestoreFocus(element) {
  return Boolean(element?.isConnected && element !== document.body && element !== document.documentElement);
}

function returnFocusToOpener(openerRef, triggerRef) {
  if (canRestoreFocus(openerRef.current)) {
    openerRef.current.focus();
    return;
  }
  if (canRestoreFocus(triggerRef.current)) {
    triggerRef.current.focus();
    return;
  }
  document.querySelector('#page')?.focus();
}

function AiDialogSurface({ open, isDocked, onOpenChange, refs, children }) {
  const keepOpenWhenDocked = (event) => {
    if (isDocked) event.preventDefault();
  };
  return (
    <Dialog open={open} modal={!isDocked} onOpenChange={onOpenChange}>
      <DialogPortal>
        {!isDocked && <DialogOverlay className="dialog-overlay" />}
        <DialogContent
          className={`tanya-ai-panel ${isDocked ? 'ai-dock' : 'ai-overlay'}`}
          aria-describedby={undefined}
          ref={refs.composer}
          onInteractOutside={keepOpenWhenDocked}
          onPointerDownOutside={keepOpenWhenDocked}
          onFocusOutside={keepOpenWhenDocked}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocusToOpener(refs.opener, refs.trigger);
          }}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            refs.composer.current?.querySelector('input')?.focus();
          }}
        >
          {children}
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}

function useDockedPanel() {
  const [isDocked, setIsDocked] = useState(false);
  useEffect(() => {
    const media = window.matchMedia?.('(min-width: 1280px)');
    if (!media) return undefined;
    const update = () => setIsDocked(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return isDocked;
}

function useAskAi(halaman, setMessages, setQuestion) {
  const mutation = useTanyaAi();
  function ask(pertanyaan, intent) {
    if (!pertanyaan.trim() || mutation.isPending) return;
    const payload = intent ? { pertanyaan, halaman, intent } : { pertanyaan, halaman };
    mutation.mutate(payload, {
      onSuccess: (answer) => {
        const draftKey = answer.id ?? crypto.randomUUID();
        setMessages((previous) => [...previous, { pertanyaan, draftKey, ...answer }]);
        setQuestion('');
      },
    });
  }
  return { mutation, ask };
}

function useAiPanelRefs() {
  return { composer: useRef(null), opener: useRef(null), trigger: useRef(null) };
}

function AiTabs({ tab, setTab }) {
  return (
    <div className="ai-tabs">
      <button type="button" aria-pressed={tab === 'chat'} onClick={() => setTab('chat')}>
        {TANYA_AI_COPY.chatTab}
      </button>
      <button type="button" aria-pressed={tab === 'riwayat'} onClick={() => setTab('riwayat')}>
        {TANYA_AI_COPY.historyTab}
      </button>
    </div>
  );
}

function AiPanelContent({ tab, setTab, chat, historyView }) {
  return (
    <>
      <header className="ai-h">
        <DialogTitle><Icon name="spark" />{TANYA_AI_COPY.title}</DialogTitle>
        <DialogClose className="btn ghost ai-close" aria-label={TANYA_AI_COPY.close}><Icon name="x" /></DialogClose>
      </header>
      <p className="ai-src">{TANYA_AI_COPY.sourceNotice}</p>
      <AiTabs tab={tab} setTab={setTab} />
      <div className="ai-body">
        {tab === 'riwayat'
          ? <AiHistoryPanel history={historyView.history} page={historyView.page} setPage={historyView.setPage} />
          : <AiChatMessages messages={chat.messages} mutation={chat.mutation} onAsk={chat.ask} onReviewProposal={chat.onReviewProposal} savedProposals={chat.savedProposals} />}
      </div>
      {tab === 'chat' && (
        <>
          <AiSuggestedQuestions suggestions={chat.suggestions} disabled={chat.mutation.isPending} onAsk={chat.ask} />
          <AiQuestionForm question={chat.question} setQuestion={chat.setQuestion} onAsk={chat.ask} pending={chat.mutation.isPending} />
        </>
      )}
    </>
  );
}

export function TanyaAiPanel() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('chat');
  const [page, setPage] = useState(1);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const isDocked = useDockedPanel();
  const context = useAiQuestion();
  const refs = useAiPanelRefs();
  const halaman = useLocation().pathname.split('/')[1] || 'beranda';
  const suggestions = useAiSuggestions(halaman);
  const history = useAiHistory(page, open && tab === 'riwayat');
  const { mutation, ask } = useAskAi(halaman, setMessages, setQuestion);

  useEffect(() => {
    if (!context?.question) return;
    refs.opener.current = document.activeElement;
    setOpen(true);
    setTab('chat');
    setQuestion(context.question.text);
  }, [context?.question, refs.opener]);

  const handleOpenChange = (isOpen) => {
    setOpen(isOpen);
    if (!isOpen) context?.clearQuestion();
  };

  return (
    <>
      <button
        ref={refs.trigger}
        className="ai-trigger"
        type="button"
        aria-label={TANYA_AI_COPY.title}
        onClick={(event) => { refs.opener.current = event.currentTarget; setOpen(true); }}
      >
        <Icon name="spark" /><span>{TANYA_AI_COPY.title}</span>
      </button>
      <AiDialogSurface open={open} isDocked={isDocked} onOpenChange={handleOpenChange} refs={refs}>
        <AiPanelContent
          tab={tab}
          setTab={setTab}
          chat={{ messages, mutation, ask, suggestions, question, setQuestion, onReviewProposal: context?.reviewProposal, savedProposals: context?.savedProposals }}
          historyView={{ history, page, setPage }}
        />
      </AiDialogSurface>
    </>
  );
}
