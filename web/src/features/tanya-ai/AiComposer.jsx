import { Icon } from '../../shared/ui/Icon.jsx';
import { TANYA_AI_COPY } from './tanya-ai.copy.js';

const MAX_QUESTION_LENGTH = 500;

export function AiSuggestedQuestions({ suggestions, disabled, onAsk }) {
  if (!suggestions.length) return null;
  return (
    <div className="ai-sugg">
      {suggestions.map((suggestion) => (
        <button type="button" key={suggestion} disabled={disabled} onClick={() => onAsk(suggestion)}>
          {suggestion}
        </button>
      ))}
    </div>
  );
}

export function AiQuestionForm({ question, setQuestion, onAsk, pending }) {
  return (
    <form
      className="ai-in"
      onSubmit={(event) => {
        event.preventDefault();
        onAsk(question);
      }}
    >
      <input
        className="input"
        aria-label={TANYA_AI_COPY.title}
        placeholder={TANYA_AI_COPY.placeholder}
        maxLength={MAX_QUESTION_LENGTH}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
      />
      <button type="submit" aria-label={TANYA_AI_COPY.send} disabled={pending || !question.trim()}>
        <Icon name="send" />
      </button>
    </form>
  );
}
