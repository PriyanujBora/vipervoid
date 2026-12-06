import { useEffect, useId, useRef, useState } from 'react';
import { Ellipsis } from 'lucide-react';

// A "…" button with a short list of less common actions. items: [{ label, icon, onClick, danger, hidden }]
export default function Menu({ items, label = 'More', align = 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const trigger = useRef(null);
  const list = useRef(null);
  const id = useId();
  const visible = items.filter((item) => !item.hidden);
  const close = (restore = false) => {
    setOpen(false);
    if (restore) trigger.current?.focus();
  };

  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => !ref.current?.contains(event.target) && setOpen(false);
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelector('button')?.focus();
  }, [open]);

  const navigate = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
    const options = [...(list.current?.querySelectorAll('button') ?? [])];
    if (!options.length || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = options.indexOf(document.activeElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
      : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    options[next]?.focus();
  };

  return (
    <div className="menu" ref={ref} onBlur={(event) => {
      if (event.relatedTarget && !ref.current?.contains(event.relatedTarget)) close();
    }}>
      <button ref={trigger} type="button" className="icon-button" aria-label={label} aria-expanded={open} aria-haspopup="menu" aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} onKeyDown={(event) => {
        if (event.key === 'ArrowDown' && visible.length) { event.preventDefault(); setOpen(true); }
      }}>
        <Ellipsis size={18} />
      </button>
      {open && (
        <div id={id} ref={list} className={`menu__list menu__list--${align}`} role="menu" aria-label={label} onKeyDown={navigate}>
          {visible
            .map(({ label: text, icon: Icon, onClick, danger }) => (
              <button
                key={text}
                type="button"
                role="menuitem"
                tabIndex={-1}
                className={`menu__item${danger ? ' menu__item--danger' : ''}`}
                onClick={() => {
                  close(true);
                  onClick();
                }}
              >
                {Icon && <Icon size={16} />}
                {text}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
