import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// A text box that offers matches from a list while typing: saved customers, items billed before.
// options: [{ key, label, detail }]. The list floats over everything (it is never scaled with the page).
export default function Suggest({ value, onChange, options, onPick, inputRef, multiline = false, ...inputProps }) {
  const ownRef = useRef(null);
  const ref = inputRef ?? ownRef;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [rect, setRect] = useState(null);
  const listId = useId();

  const query = String(value ?? '').trim().toLowerCase();
  const shown =
    open && query
      ? options.filter((option) => option.label.toLowerCase().includes(query) && option.label.toLowerCase() !== query).slice(0, 6)
      : [];
  const activeIndex = shown.length ? Math.min(active, shown.length - 1) : -1;
  const expanded = Boolean(shown.length && rect);

  // Follow the box while the page scrolls (or the phone keyboard pushes it up).
  useEffect(() => {
    if (!open) return undefined;
    const place = () => setRect(ref.current?.getBoundingClientRect() ?? null);
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open, ref]);

  const pick = (option) => {
    setOpen(false);
    onPick(option);
  };

  const Tag = multiline ? 'textarea' : 'input';

  return (
    <>
      <Tag
        {...inputProps}
        ref={ref}
        value={value ?? ''}
        autoComplete="off"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={expanded && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={(event) => {
          setOpen(true);
          inputProps.onFocus?.(event);
        }}
        onBlur={(event) => {
          setOpen(false);
          inputProps.onBlur?.(event);
        }}
        onKeyDown={(event) => {
          if (shown.length > 0 && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            setActive((activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length);
          } else if (shown.length > 0 && event.key === 'Enter') {
            event.preventDefault();
            pick(shown[activeIndex]);
          } else if (event.key === 'Escape' && expanded) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
          }
          if (!event.defaultPrevented) inputProps.onKeyDown?.(event);
        }}
      />
      {shown.length > 0 &&
        rect &&
        createPortal(
          <ul id={listId} className="suggest" data-sheet-owner={ref.current?.closest('.sheet')?.id} style={{
            left: Math.max(8, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 220) - 8)),
            top: rect.bottom + 4,
            minWidth: Math.min(window.innerWidth - 16, Math.max(rect.width, 220)),
            maxWidth: 'calc(100vw - 16px)',
          }} role="listbox">
            {shown.map((option, index) => (
              <li key={option.key} id={`${listId}-${index}`} role="option" aria-selected={index === activeIndex}>
                <div
                  className={`suggest__option${index === activeIndex ? ' is-active' : ''}`}
                  // Keep focus in the box so it doesn't close before the click lands.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => pick(option)}
                >
                  <span>{option.label}</span>
                  {option.detail && <span className="suggest__detail">{option.detail}</span>}
                </div>
              </li>
            ))}
          </ul>,
          document.body
        )}
    </>
  );
}
