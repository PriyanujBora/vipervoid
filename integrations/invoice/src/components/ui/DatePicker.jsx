import { useId, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import Calendar from './Calendar';
import Popover from './Popover';
import { formatDay, todayDay } from '../../utils/format';

/**
 * One date, picked on the app's calendar. `value` / `onChange` hold 'YYYY-MM-DD'.
 * `triggerClassName` / `triggerStyle` replace the button's look (e.g. a spot on the bill page).
 */
export default function DatePicker({ value, onChange, label = 'Date', placeholder = 'Pick a date', size = 'md', triggerClassName, triggerStyle }) {
  const triggerRef = useRef(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState((value || todayDay()).slice(0, 7));

  const pick = (day) => {
    onChange(day);
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName ?? `dropdown dropdown--${size}${open ? ' is-open' : ''}`}
        style={triggerStyle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`${label}: ${value ? formatDay(value) : placeholder}`}
        onClick={() => {
          setMonth((value || todayDay()).slice(0, 7));
          setOpen(!open);
        }}
        onKeyDown={(event) => {
          if (open && event.key === 'Escape') {
            // Close only the calendar, not a dialog it is in.
            event.stopPropagation();
            setOpen(false);
          }
        }}
      >
        <span className={`dropdown__value${value ? '' : ' is-placeholder'}`}>{value ? formatDay(value) : placeholder}</span>
        {!triggerClassName && <CalendarDays size={16} className="dropdown__chevron" />}
      </button>
      <Popover id={id} role="dialog" aria-label={label} anchorRef={triggerRef} open={open} onClose={() => setOpen(false)} minWidth={280} className="date-picker">
        <Calendar month={month} onMonthChange={setMonth} from={value} to={value} onPick={pick} takeFocus />
        <div className="date-picker__foot">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => pick(todayDay())}>
            Today
          </button>
        </div>
      </Popover>
    </>
  );
}
