import { TANYA_AI_COPY } from './tanya-ai.copy.js';
import { useState } from 'react';
import { Drawer } from '../../shared/ui/Drawer.jsx';
import { FeatureSection } from '../../shared/ui/FeatureSection.jsx';

// Acuan tampilan: aiAnswer() di mockup/index.html.
function ChatPanel() { return <FeatureSection title={TANYA_AI_COPY.title} />; }
function SuggestedQuestions() { return <FeatureSection title={TANYA_AI_COPY.question} />; }

export function TanyaAiPanel() {
  const [open, setOpen] = useState(false);
  return <>
    <button className="button-primary" type="button" onClick={() => setOpen(true)}>{TANYA_AI_COPY.title}</button>
    <Drawer open={open} title={TANYA_AI_COPY.title} onClose={() => setOpen(false)}>
      <ChatPanel />
      <SuggestedQuestions />
    </Drawer>
  </>;
}
