import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Dropdown from '../ui/Dropdown';
import { COLORS } from '../../utils/design';

// Small, labelled controls for the template editor's side panel.

const clamp = (value, min = -Infinity, max = Infinity) => Math.min(Math.max(value, min), max);

export function Section({ title, children, collapsible = false, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="props__section">
      {collapsible ? (
        <button type="button" className="props__title props__title--toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {title}
          <ChevronDown size={14} />
        </button>
      ) : (
        <h3 className="props__title">{title}</h3>
      )}
      {open && <div className="props__body">{children}</div>}
    </section>
  );
}

export function Row({ label, children }) {
  return (
    <div className="prop">
      <span className="prop__label">{label}</span>
      <div className="prop__control">{children}</div>
    </div>
  );
}

// A number that updates as you type (so the page follows), but can be cleared while typing.
export function NumberInput({ value, onChange, min, max, step = 1, suffix, label }) {
  const [draft, setDraft] = useState(null);
  const shown = draft ?? (Number.isFinite(value) ? String(Math.round(value * 100) / 100) : '');
  return (
    <span className="number-input">
      <input
        className="input input--sm"
        type="number"
        inputMode="decimal"
        aria-label={label}
        value={shown}
        min={min}
        max={max}
        step={step}
        onChange={(event) => {
          setDraft(event.target.value);
          const number = parseFloat(event.target.value);
          if (Number.isFinite(number)) onChange(clamp(number, min, max));
        }}
        onBlur={() => setDraft(null)}
      />
      {suffix && <span className="number-input__suffix">{suffix}</span>}
    </span>
  );
}

// A few ready colours plus any other; `allowNone` adds "no colour" (stored as null).
export function ColorPicker({ value, onChange, allowNone = false, label }) {
  return (
    <div className="swatches" role="group" aria-label={label}>
      {allowNone && (
        <button type="button" className={`swatch swatch--none${value === null ? ' is-on' : ''}`} title="None" aria-label="None" onClick={() => onChange(null)} />
      )}
      {COLORS.map((color) => (
        <button
          key={color}
          type="button"
          className={`swatch${value?.toLowerCase() === color ? ' is-on' : ''}`}
          style={{ background: color }}
          title={color}
          aria-label={color}
          onClick={() => onChange(color)}
        />
      ))}
      <label className="swatch swatch--custom" title="Another colour">
        <input type="color" value={value ? value.slice(0, 7) : '#ffffff'} onChange={(event) => onChange(event.target.value)} aria-label="Another colour" />
      </label>
    </div>
  );
}

export function Switch({ checked, onChange, label, hint }) {
  return (
    <label className="switch">
      <span className="switch__text">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="switch__track" aria-hidden="true" />
    </label>
  );
}

// Toggle buttons with icons, e.g. bold / italic / underline. options: [{ value, icon, label }]
export function IconToggles({ options, isOn, onToggle, label }) {
  return (
    <div className="icon-toggles" role="group" aria-label={label}>
      {options.map(({ value, icon: Icon, label: text }) => (
        <button key={value} type="button" className="icon-toggles__button" aria-pressed={isOn(value)} title={text} aria-label={text} onClick={() => onToggle(value)}>
          <Icon size={16} />
        </button>
      ))}
    </div>
  );
}

export function Select({ value, onChange, options, label }) {
  return <Dropdown value={value} onChange={onChange} options={options} label={label} size="sm" minWidth={180} />;
}
