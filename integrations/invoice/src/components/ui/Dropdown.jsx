import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import Popover from './Popover';

const SEARCH_FROM = 8;

/**
 * The app's own select: a button showing the choice, and a list that floats over everything.
 * options: [{ value, label, detail?, disabled? }]. Long lists get a search box.
 * `triggerClassName` / `triggerStyle` replace the button's look (e.g. a spot on the bill page).
 */
export default function Dropdown({
  value,
  onChange,
  options,
  label,
  placeholder = 'Choose…',
  size = 'md',
  triggerClassName,
  triggerStyle,
  minWidth = 200,
}) {
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const selected = options.find((option) => String(option.value) === String(value));
  const searchable = options.length >= SEARCH_FROM;
  const shown = query ? options.filter((option) => option.label.toLowerCase().includes(query.trim().toLowerCase())) : options;
  const enabled = shown.flatMap((option, index) => option.disabled ? [] : [index]);
  const activeIndex = enabled.includes(active) ? active : enabled[0];

  const show = () => {
    setQuery('');
    setActive(Math.max(0, options.indexOf(selected)));
    setOpen(true);
  };

  const pick = (option) => {
    if (!option || option.disabled) return;
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  // The list takes the keyboard when it opens (a search box focuses itself).
  useEffect(() => {
    if (open && !searchable) listRef.current?.focus();
  }, [open, searchable]);

  // Keep the highlighted option in view.
  useEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  const onListKey = (event) => {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && enabled.length) {
      if ((event.key === 'Home' || event.key === 'End') && event.target.tagName === 'INPUT') return;
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const position = enabled.indexOf(activeIndex);
      setActive(event.key === 'Home' ? enabled[0] : event.key === 'End' ? enabled.at(-1) : enabled[(position + step + enabled.length) % enabled.length]);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      pick(shown[activeIndex]);
    } else if (event.key === 'Tab') {
      triggerRef.current?.focus();
      setOpen(false);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName ?? `dropdown dropdown--${size}${open ? ' is-open' : ''}`}
        style={triggerStyle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={label ? `${label}: ${selected?.label ?? placeholder}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(event) => {
          if (!open && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault();
            show();
          } else if (open && event.key === 'Escape') {
            // Close only the list, not a dialog it is in.
            event.stopPropagation();
            setOpen(false);
          }
        }}
      >
        <span className={`dropdown__value${selected ? '' : ' is-placeholder'}`}>{selected?.label ?? placeholder}</span>
        {!triggerClassName && <ChevronDown size={size === 'sm' ? 14 : 16} className="dropdown__chevron" />}
      </button>

      <Popover anchorRef={triggerRef} open={open} onClose={() => setOpen(false)} minWidth={minWidth} className="dropdown__panel">
        <div onKeyDown={onListKey}>
          {searchable && (
            <label className="dropdown__search">
              <Search size={15} />
              <input
                autoFocus
                placeholder="Search"
                aria-label="Search options"
                role="combobox"
                aria-expanded="true"
                aria-controls={id}
                aria-autocomplete="list"
                aria-activedescendant={activeIndex == null ? undefined : `${id}-${activeIndex}`}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
              />
            </label>
          )}
          <ul id={id} ref={listRef} className="dropdown__list" role="listbox" aria-label={label ?? 'Options'} tabIndex={-1}
            aria-activedescendant={activeIndex == null ? undefined : `${id}-${activeIndex}`}>
            {shown.map((option, index) => {
              const isSelected = option === selected;
              return (
                <li key={option.value} id={`${id}-${index}`} role="option" aria-selected={isSelected} aria-disabled={option.disabled}>
                  <div
                    data-index={index}
                    className={`dropdown__option${index === activeIndex ? ' is-active' : ''}${isSelected ? ' is-selected' : ''}`}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => pick(option)}
                  >
                    <span className="dropdown__label">
                      {option.label}
                      {option.detail && <small>{option.detail}</small>}
                    </span>
                    {isSelected && <Check size={15} />}
                  </div>
                </li>
              );
            })}
            {shown.length === 0 && <li className="dropdown__empty">Nothing matches</li>}
          </ul>
        </div>
      </Popover>
    </>
  );
}
