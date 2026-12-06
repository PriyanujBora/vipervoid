import { useState } from 'react';
import { X } from 'lucide-react';
import Calendar from './Calendar';
import { formatDay, todayDay } from '../../utils/format';

const days = (from, to) => Math.round((new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`)) / 86400000) + 1;

/**
 * Picking a stretch of days on a calendar: the first click is the start, then only that day or later
 * ones can be the end. Clicking the start again picks just that day. Clear starts over.
 * `value` / `onChange` hold { from, to }; `to` is null while the end is still to be picked.
 */
export default function DateRangePicker({ value, onChange, max = todayDay() }) {
  const [month, setMonth] = useState(() => (value.to ?? value.from ?? max).slice(0, 7));
  const [hover, setHover] = useState(null);
  const picking = Boolean(value.from && !value.to);

  const pick = (day) => {
    setHover(null);
    if (picking) onChange({ from: value.from, to: day });
    else onChange({ from: day, to: null });
  };

  let hint = 'Pick the first day';
  if (picking) hint = `From ${formatDay(value.from)} — now pick the last day`;
  else if (value.from && value.from === value.to) hint = formatDay(value.from);
  else if (value.from) hint = `${formatDay(value.from)} – ${formatDay(value.to)} · ${days(value.from, value.to)} days`;

  // While the end is being picked, hovering a later day previews the range.
  const previewEnd = picking && hover && hover > value.from ? hover : null;

  return (
    <div className="range-picker">
      <div className="range-picker__top">
        <p className={`range-picker__hint${picking ? ' is-picking' : ''}`} aria-live="polite">
          {hint}
        </p>
        {value.from && (
          <button
            type="button"
            className="range-picker__clear"
            onClick={() => {
              setHover(null);
              onChange({ from: null, to: null });
            }}
          >
            <X size={14} /> Clear
          </button>
        )}
      </div>
      {picking && <p className="range-picker__sub">Tap {formatDay(value.from)} again for just that day.</p>}
      <Calendar
        month={month}
        onMonthChange={setMonth}
        from={value.from}
        to={picking ? previewEnd : value.to}
        preview={Boolean(previewEnd)}
        min={picking ? value.from : undefined}
        max={max}
        onPick={pick}
        onHover={setHover}
      />
    </div>
  );
}
