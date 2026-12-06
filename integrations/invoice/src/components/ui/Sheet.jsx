import { useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const dialogs = [];
const focusable = 'button, input, select, textarea, a[href], [tabindex], [contenteditable="true"]';

/**
 * When `size` changes, glide the dialog from its old box to its new one. The contents are laid out at
 * their final width straight away (so nothing reflows mid-way) and fade in as the box opens up to them.
 */
function useMorph(size) {
  const sheetRef = useRef(null);
  const bodyRef = useRef(null);
  const shownSize = useRef(size);
  const from = useRef(null);

  // Read the old box while rendering, before React changes the page.
  if (shownSize.current !== size) {
    shownSize.current = size;
    from.current = sheetRef.current?.getBoundingClientRect() ?? null;
  }

  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    const body = bodyRef.current;
    const first = from.current;
    from.current = null;
    if (!sheet || !body || !first) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const last = sheet.getBoundingClientRect();
    if (Math.abs(last.width - first.width) < 1 && Math.abs(last.height - first.height) < 1) return undefined;

    body.style.width = `${body.getBoundingClientRect().width}px`;
    body.style.flexShrink = '0';
    body.style.overflow = 'hidden';
    sheet.style.overflow = 'hidden';

    const box = sheet.animate(
      [
        { width: `${first.width}px`, height: `${first.height}px`, maxWidth: 'none' },
        { width: `${last.width}px`, height: `${last.height}px`, maxWidth: 'none' },
      ],
      { duration: 340, easing: EASE }
    );
    const fade = body.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], {
      duration: 260,
      delay: 70,
      easing: 'ease-out',
      fill: 'backwards',
    });

    const tidy = () => {
      body.style.width = '';
      body.style.flexShrink = '';
      body.style.overflow = '';
      sheet.style.overflow = '';
    };
    box.onfinish = tidy;
    return () => {
      box.cancel();
      fade.cancel();
      tidy();
    };
  }, [size]);

  return { sheetRef, bodyRef };
}

// A dialog: centred on a computer, sliding up from the bottom on a phone. Escape or the backdrop closes it.
export default function Sheet({ open, onClose, title, children, footer, size = 'medium', dim = true, busy = false }) {
  const { sheetRef, bodyRef } = useMorph(open ? size : null);
  const id = useId();
  const close = useRef(onClose);
  const busyRef = useRef(busy);
  const opener = useRef(null);
  if (open && !opener.current) opener.current = document.activeElement;
  if (!open) opener.current = null;
  close.current = onClose;
  busyRef.current = busy;

  useLayoutEffect(() => {
    if (!open) return undefined;
    const sheet = sheetRef.current;
    const root = document.getElementById('root');
    const previous = opener.current;
    const top = () => dialogs.at(-1) === sheet;
    const inLayer = (node) => sheet.contains(node) || node.closest?.('[data-sheet-owner]')?.dataset.sheetOwner === id;
    const options = () => [...document.querySelectorAll(focusable)].filter((node) =>
      inLayer(node) && node.tabIndex >= 0 && !node.disabled && !node.closest('[inert]') && node.getClientRects().length);
    const focus = () => (sheet.querySelector('[autofocus]') ?? options()[0] ?? sheet).focus({ preventScroll: true });
    dialogs.push(sheet);
    if (root) root.inert = true;
    if (!inLayer(document.activeElement)) focus();
    const keydown = (event) => {
      if (!top() || event.defaultPrevented) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!busyRef.current) close.current();
      }
      if (event.key !== 'Tab') return;
      const controls = options();
      const index = controls.indexOf(document.activeElement);
      if (index !== -1 && (event.shiftKey ? index > 0 : index < controls.length - 1)) return;
      event.preventDefault();
      (controls[event.shiftKey ? controls.length - 1 : 0] ?? sheet).focus();
    };
    const focusin = (event) => {
      if (top() && !inLayer(event.target)) focus();
    };
    window.addEventListener('keydown', keydown);
    document.addEventListener('focusin', focusin);
    return () => {
      const wasTop = top();
      dialogs.splice(dialogs.indexOf(sheet), 1);
      if (root && !dialogs.length) root.inert = false;
      window.removeEventListener('keydown', keydown);
      document.removeEventListener('focusin', focusin);
      if (wasTop && previous?.isConnected && previous !== document.body) previous.focus({ preventScroll: true });
    };
  }, [id, open, sheetRef]);

  if (!open) return null;

  return createPortal(
    <div className={`sheet-backdrop${dim ? '' : ' sheet-backdrop--clear'}`} onMouseDown={(event) => {
      if (!busy && dialogs.at(-1) === sheetRef.current && event.target === event.currentTarget) onClose();
    }}>
      <div id={id} ref={sheetRef} className={`sheet sheet--${size}`} role="dialog" aria-modal="true" aria-label={title} aria-busy={busy} tabIndex={-1}>
        <div className="sheet__head">
          <h2 className="sheet__title">{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose} disabled={busy}>
            <X size={18} />
          </button>
        </div>
        <div ref={bodyRef} className="sheet__body">
          {children}
        </div>
        {footer && <div className="sheet__foot">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
