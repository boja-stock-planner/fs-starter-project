import { Input } from './input.jsx';
import { useEffect, useId, useRef, useState } from 'react';

const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 10 });
function formatNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
    ? numberFormat.format(value)
    : (value ?? '');
}

export function NumberField({ label, unit, hint, isContoh, error, value, onChange }) {
  const id = useId();
  const focused = useRef(false);
  const [draft, setDraft] = useState(() => formatNumber(value));
  useEffect(() => {
    if (!focused.current) setDraft(formatNumber(value));
  }, [value]);
  function changeNumber(event) {
    const next = event.target.value;
    setDraft(next);
    const normalized = next.replace(/\./g, '').replace(',', '.');
    const parsed = normalized === '' ? '' : Number(normalized);
    onChange(Number.isFinite(parsed) ? parsed : next);
  }
  return (
    <div className="set-item">
      <label className="field-label" htmlFor={id}>
        {label}
        {isContoh && <span className="flag">contoh</span>}
      </label>
      <div className="unit">
        <Input
          id={id}
          className="number-input"
          type="text"
          inputMode="decimal"
          value={draft}
          onChange={changeNumber}
          onFocus={() => {
            focused.current = true;
          }}
          onBlur={() => {
            focused.current = false;
            setDraft(formatNumber(value));
          }}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <span>{unit}</span>
      </div>
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
      {hint && <p className="field-hint">Dipakai untuk: {hint}</p>}
    </div>
  );
}
