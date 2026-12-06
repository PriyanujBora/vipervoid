import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const GAP = 6;
const MARGIN = 8;

/**
 * A panel floating under (or, without room, over) `anchorRef`, above everything else: dialogs and
 * the scaled bill page included, so it is never clipped or shrunk. Clicking outside or Escape closes
 * it; it follows the anchor while the page scrolls.
 */
export default function Popover({ anchorRef, open, onClose, children, className = '', minWidth = 0, ...panelProps }) {
  const panelRef = useRef(null);
  const [place, setPlace] = useState(null);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const position = () => {
      const anchor = anchorRef.current?.getBoundingClientRect();
      const panel = panelRef.current;
      if (!anchor || !panel) return;
      const availableWidth = Math.max(0, window.innerWidth - MARGIN * 2);
      const width = Math.min(availableWidth, Math.max(anchor.width, minWidth, panel.offsetWidth));
      const height = panel.offsetHeight;
      const below = window.innerHeight - anchor.bottom - GAP - MARGIN;
      const top = below >= height || below >= anchor.top - GAP - MARGIN ? anchor.bottom + GAP : Math.max(MARGIN, anchor.top - GAP - height);
      const left = Math.max(MARGIN, Math.min(anchor.left, window.innerWidth - width - MARGIN));
      setPlace({ top, left, minWidth: Math.min(availableWidth, Math.max(anchor.width, minWidth)), maxWidth: availableWidth });
    };
    position();
    window.addEventListener('scroll', position, true);
    window.addEventListener('resize', position);
    const observer = new ResizeObserver(position);
    observer.observe(panelRef.current);
    if (anchorRef.current) observer.observe(anchorRef.current);
    return () => {
      window.removeEventListener('scroll', position, true);
      window.removeEventListener('resize', position);
      observer.disconnect();
    };
  }, [open, anchorRef, minWidth]);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => {
      if (!panelRef.current?.contains(event.target) && !anchorRef.current?.contains(event.target)) onClose();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open, onClose, anchorRef]);

  if (!open) return null;

  return createPortal(
    <div
      {...panelProps}
      ref={panelRef}
      className={`popover ${className}`}
      data-sheet-owner={anchorRef.current?.closest('.sheet')?.id}
      style={place ?? { top: -9999, left: -9999 }}
      onKeyDown={(event) => {
        // Escape closes only this, not a dialog behind it.
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
          anchorRef.current?.focus();
        }
      }}
    >
      {children}
    </div>,
    document.body
  );
}
