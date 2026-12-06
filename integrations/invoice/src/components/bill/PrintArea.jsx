import { createPortal } from 'react-dom';
import Paper from '../paper/Paper';

// The bill at its real size, off screen and outside the app, so that printing shows only it
// (see .print-area in index.css).
export default function PrintArea({ paperRef, ...paperProps }) {
  return createPortal(
    <div className="print-area" aria-hidden="true" inert>
      <Paper {...paperProps} paperRef={paperRef} mode="view" />
    </div>,
    document.body
  );
}
