// Small controls the popups share.
export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={String(v)} className={String(v) === String(value) ? 'on' : ''} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

export function Slider({ min, max, step, value, onChange, label }) {
  return <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />;
}

// one labelled row of an options grid (.opts is a two-column grid: label, control)
export function Row({ label, children }) {
  return <><label>{label}</label>{children}</>;
}
