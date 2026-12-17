export function InlineError({ message, onRetry }) {
  return (
    <div className="inline-error" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button className="button" type="button" onClick={onRetry}>
          Coba lagi
        </button>
      )}
    </div>
  );
}
