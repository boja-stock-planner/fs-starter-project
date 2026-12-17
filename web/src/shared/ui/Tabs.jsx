export function Tabs({ items, value, onChange, label }) {
  return <>
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map(([key, text]) => <button key={key} type="button" role="tab" aria-selected={value === key} onClick={() => onChange(key)}>{text}</button>)}
    </div>
    <select className="input tab-select" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      {items.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  </>;
}
