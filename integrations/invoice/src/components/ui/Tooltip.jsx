import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const GAP = 10;
const MARGIN = 10;

/**
 * A friendly, instant hover tooltip drawn above everything via a portal so scrolling panels never
 * clip it. Can show a simple one-line hint, or a rich card with a title, explanation and example.
 */
export default function Tooltip({ title, content, example, badge, side = 'right', children }) {
  const triggerRef = useRef(null);
  const tipRef = useRef(null);
  const timerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const show = (event) => {
    // Touch taps should activate the button, not leave a hover card hanging.
    if (event?.pointerType === 'touch') return;
    clearTimer();
    timerRef.current = setTimeout(() => setOpen(true), 90);
  };

  const hide = () => {
    clearTimer();
    setOpen(false);
  };

  useEffect(() => () => clearTimer(), []);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const position = () => {
      const anchor = triggerRef.current?.getBoundingClientRect();
      const tip = tipRef.current;
      if (!anchor || !tip) return;
      const width = tip.offsetWidth;
      const height = tip.offsetHeight;

      let top;
      let left;
      if (side === 'right') {
        left = anchor.right + GAP;
        if (left + width > window.innerWidth - MARGIN) {
          left = Math.max(MARGIN, anchor.left - width - GAP);
        }
        top = anchor.top + anchor.height / 2 - height / 2;
        top = Math.min(Math.max(MARGIN, top), window.innerHeight - height - MARGIN);
      } else if (side === 'top') {
        top = anchor.top - height - GAP;
        if (top < MARGIN) top = anchor.bottom + GAP;
        left = anchor.left + anchor.width / 2 - width / 2;
        left = Math.min(Math.max(MARGIN, left), window.innerWidth - width - MARGIN);
      } else {
        top = anchor.bottom + GAP;
        if (top + height > window.innerHeight - MARGIN) top = Math.max(MARGIN, anchor.top - height - GAP);
        left = anchor.left + anchor.width / 2 - width / 2;
        left = Math.min(Math.max(MARGIN, left), window.innerWidth - width - MARGIN);
      }
      setPlace({ top: Math.round(top), left: Math.round(left) });
    };
    position();
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [open, side]);

  if (!content && !title) return children;

  return (
    <>
      <span
        ref={triggerRef}
        className="tooltip-trigger"
        onPointerEnter={show}
        onPointerLeave={hide}
        onPointerDown={hide}
        onFocus={show}
        onBlur={hide}
      >
        {children}
      </span>
      {open &&
        createPortal(
          <div
            ref={tipRef}
            role="tooltip"
            className={`tooltip-card${title || example || badge ? ' tooltip-card--rich' : ''}`}
            style={place ?? { top: -9999, left: -9999 }}
          >
            {title && (
              <div className="tooltip-card__head">
                <strong className="tooltip-card__title">{title}</strong>
                {badge && <span className="tooltip-card__badge">{badge}</span>}
              </div>
            )}
            {content && <p className="tooltip-card__text">{content}</p>}
            {example && <p className="tooltip-card__example">{example}</p>}
          </div>,
          document.body
        )}
    </>
  );
}
