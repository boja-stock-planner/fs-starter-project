import { createContext, useContext, useState } from 'react';

const AiQuestionContext = createContext(null);

function buildDraftKey(usulan, draftKey) {
  if (draftKey) return draftKey;
  return `${usulan.produkId}:${usulan.jumlah}:${usulan.unit}`;
}

export function AiQuestionProvider({ children }) {
  const [question, setQuestion] = useState(null);
  const [proposal, setProposal] = useState(null);
  const [savedProposals, setSavedProposals] = useState({});

  const reviewProposal = (usulan, draftKey) => {
    if (!usulan) return;
    setProposal({ ...usulan, draftKey: buildDraftKey(usulan, draftKey) });
  };

  const markProposalSaved = (draftKey, produksi) => {
    if (!draftKey) return;
    setSavedProposals((previous) => ({ ...previous, [draftKey]: produksi }));
  };

  return (
    <AiQuestionContext.Provider
      value={{
        question,
        openQuestion: (text) => setQuestion({ text }),
        clearQuestion: () => setQuestion(null),
        proposal,
        savedProposals,
        reviewProposal,
        clearProposal: () => setProposal(null),
        markProposalSaved,
      }}
    >
      {children}
    </AiQuestionContext.Provider>
  );
}

export function useAiQuestion() {
  return useContext(AiQuestionContext);
}
