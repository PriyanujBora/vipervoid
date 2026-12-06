import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDay, formatMonth, todayDay } from '../../utils/format';
import { shiftMonth } from '../../utils/period';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const pad = (n) => String(n).padStart(2, '0');

// The days of a month ('2026-11'), with empty places before the 1st so it starts on its weekday.
const monthDays = (month) => {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1).getDay();
  const count = new Date(y, m, 0).getDate();
  return [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${pad(i + 1)}`)];
};

/**
 * One month of days to pick from.
 *   from / to   the chosen day, or range (to ≥ from)
 *   preview     the range is only a preview (the end is the day being hovered), drawn lighter
 *   min / max   days outside them can't be picked
 */
export default function Calendar({ month, onMonthChange, from, to, preview = false, min, max, onPick, onHover, takeFocus = false }) {
  const calendar = useRef(null);
  const focusDate = useRef(null);
  const [focusedDay, setFocusedDay] = useState(null);
  const today = todayDay();
  const end = to ?? from;
  const isRange = Boolean(from && end && end > from);
  const canGoBack = !min || shiftMonth(month, -1) >= min.slice(0, 7);
  const canGoForward = !max || shiftMonth(month, 1) <= max.slice(0, 7);
  const days = monthDays(month);
  const lastDay = days.at(-1);
  const selectable = (day) => day && !(min && day < min) && !(max && day > max);
  const start = [focusedDay, from, today].find((day) => day?.startsWith(month) && selectable(day)) ?? days.find(selectable);

  useLayoutEffect(() => {
    if (focusDate.current || takeFocus) {
      const requested = focusDate.current ?? start;
      focusDate.current = null;
      calendar.current?.querySelector(`[data-day="${requested}"]`)?.focus();
    }
  }, [month, takeFocus]); // Reposition focus after a keyboard month change or when a picker opens.

  const navigateDay = (event, day) => {
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + offsets[event.key]);
    const next = date.toISOString().slice(0, 10);
    if (!selectable(next)) return;
    setFocusedDay(next);
    const nextMonth = next.slice(0, 7);
    if (nextMonth === month) calendar.current?.querySelector(`[data-day="${next}"]`)?.focus();
    else {
      focusDate.current = next;
      onMonthChange(nextMonth);
    }
  };

  return (
    <div ref={calendar} className="calendar" onMouseLeave={() => onHover?.(null)}>
      <div className="calendar__head">
        <button type="button" className="icon-button" aria-label="Month before" disabled={!canGoBack} onClick={() => onMonthChange(shiftMonth(month, -1))}>
          <ChevronLeft size={18} />
        </button>
        <span className="calendar__month" aria-live="polite">{formatMonth(month)}</span>
        <button type="button" className="icon-button" aria-label="Month after" disabled={!canGoForward} onClick={() => onMonthChange(shiftMonth(month, 1))}>
          <ChevronRight size={18} />
        </button>
      </div>
      <div className={`calendar__grid${preview ? ' is-preview' : ''}`} role="group" aria-label={formatMonth(month)}>
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} className="calendar__weekday" aria-hidden="true">
            {weekday}
          </span>
        ))}
        {days.map((day, index) => {
          if (!day) return <span key={`blank-${index}`} />;
          const disabled = Boolean((min && day < min) || (max && day > max));
          const column = index % 7;
          // The band joining a range: a full strip between the ends, half a strip at each end,
          // rounded off where a week or the month starts or ends.
          const inBand = isRange && day >= from && day <= end;
          const classes = [
            'calendar__day',
            inBand && 'in-band',
            inBand && day === from && 'band-start',
            inBand && day === end && 'band-end',
            inBand && (column === 0 || day.endsWith('-01')) && 'band-row-start',
            inBand && (column === 6 || day === lastDay) && 'band-row-end',
            (day === from || day === end) && 'is-chosen',
            day === today && 'is-today',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={day}
              type="button"
              className={classes}
              disabled={disabled}
              data-day={day}
              tabIndex={day === start ? 0 : -1}
              aria-pressed={day === from || day === end}
              aria-current={day === today ? 'date' : undefined}
              aria-label={formatDay(day)}
              onClick={() => onPick(day)}
              onFocus={() => setFocusedDay(day)}
              onKeyDown={(event) => navigateDay(event, day)}
              onMouseEnter={() => onHover?.(day)}
            >
              <span className="calendar__num">{Number(day.slice(8))}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
