import { useLayoutEffect, useRef, useState } from 'react';
import { Copy, PenLine, SlidersHorizontal, Trash2 } from 'lucide-react';
import Paper from '../paper/Paper';
import Tooltip from '../ui/Tooltip';
import { ADD_MIME } from './add-items';
import { frameBox, PX_PER_PT } from '../../utils/design';
import { snapBox } from '../../utils/snapping';
import { pt } from '../paper/styles';

const MIN_SIZE = 4;
const ALL_HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const round = (value) => Math.round(value * 10) / 10;

// Which handles an element gets: lines stretch along their length, pictures keep their shape.
const handlesFor = (element) => {
  if (element.locked) return [];
  if (element.type === 'line') return element.vertical ? ['n', 's'] : ['w', 'e'];
  if (element.type === 'image') return ['nw', 'ne', 'se', 'sw'];
  return ALL_HANDLES;
};

const canType = (element) => (element.type === 'text' && !element.source) || element.type === 'blank';

/**
 * The page in the template editor. Click to select, drag to move (edges and centres snap to the
 * page and to other elements), drag the handles to resize, double-click text to type on the page.
 * Things from the Add panel can be dropped onto it. Positions are page points; it is drawn at `zoom`.
 */
export default function DesignerCanvas({
  design,
  business,
  bill,
  zoom,
  selectedId,
  editingId,
  snap,
  onSelect,
  onChange,
  onCommit,
  onCancel,
  onStartEditing,
  onEditDone,
  onDrop,
  onAction,
  onShowProperties,
}) {
  const paperRef = useRef(null);
  const stopTracking = useRef(null);
  const [guides, setGuides] = useState([]);
  const scale = zoom * PX_PER_PT; // screen px per page point
  const { page } = design;
  const [paperHeight, setPaperHeight] = useState(page.height * PX_PER_PT);

  // The page grows with the items table; the scaled canvas follows its real height.
  useLayoutEffect(() => {
    const node = paperRef.current;
    const measure = () => setPaperHeight(node.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => {
      observer.disconnect();
      stopTracking.current?.();
    };
  }, []);
  const selected = design.elements.find((element) => element.id === selectedId) ?? null;

  // Follows the pointer until it is released; `step(dx, dy)` gets the distance moved in points.
  const track = (event, step) => {
    if (stopTracking.current) return;
    const pointerId = event.pointerId;
    const start = { x: event.clientX, y: event.clientY };
    let moved = false;
    const move = (moveEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      if (!moved && Math.hypot(moveEvent.clientX - start.x, moveEvent.clientY - start.y) < 3) return;
      moved = true;
      step((moveEvent.clientX - start.x) / scale, (moveEvent.clientY - start.y) / scale);
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', finishCancel);
      stopTracking.current = null;
    };
    const up = (upEvent) => {
      if (upEvent.pointerId !== pointerId) return;
      cleanup();
      setGuides([]);
      if (moved) onCommit();
    };
    const finishCancel = () => {
      cleanup();
      setGuides([]);
      if (moved) onCancel();
    };
    const cancel = (cancelEvent) => {
      if (cancelEvent.pointerId === pointerId) finishCancel();
    };
    stopTracking.current = cleanup;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', finishCancel);
  };

  const startDrag = (element) => (event) => {
    if (event.button !== 0 || editingId === element.id) return;
    event.stopPropagation();
    onSelect(element.id);
    if (element.locked) return;
    const box = frameBox(element);
    const others = design.elements.filter((other) => other.id !== element.id).map(frameBox);
    track(event, (dx, dy) => {
      let x = box.x + dx;
      let y = box.y + dy;
      if (snap) {
        const snapped = snapBox({ ...box, x, y }, others, page, 6 / scale);
        ({ x, y } = snapped);
        setGuides(snapped.guides);
      }
      onChange(element.id, { x: round(x), y: round(y) }, { transient: true });
    });
  };

  const startResize = (element, handle) => (event) => {
    event.stopPropagation();
    event.preventDefault();
    const box = frameBox(element);
    const ratio = box.width / Math.max(box.height, 1);
    track(event, (dx, dy) => {
      let { x, y, width, height } = box;
      if (handle.includes('e')) width = Math.max(MIN_SIZE, box.width + dx);
      if (handle.includes('w')) {
        width = Math.max(MIN_SIZE, box.width - dx);
        x = box.x + box.width - width;
      }
      if (handle.includes('s')) height = Math.max(MIN_SIZE, box.height + dy);
      if (handle.includes('n')) {
        height = Math.max(MIN_SIZE, box.height - dy);
        y = box.y + box.height - height;
      }
      if (element.type === 'image') {
        height = width / ratio;
        if (handle.includes('n')) y = box.y + box.height - height;
      }
      const patch = element.type === 'line' ? (element.vertical ? { y, height } : { x, width }) : { x, y, width, height };
      onChange(element.id, Object.fromEntries(Object.entries(patch).map(([key, value]) => [key, round(value)])), { transient: true });
    });
  };

  const frameProps = (element) => ({
    className: `paper__el paper__el--${element.type}${element.id === selectedId ? ' is-selected' : ''}${element.locked ? ' is-locked' : ''}`,
    onPointerDown: startDrag(element),
    onDoubleClick: () => canType(element) && !element.locked && onStartEditing(element.id),
  });

  const pointFromEvent = (event) => {
    const rect = paperRef.current.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / scale, y: (event.clientY - rect.top) / scale };
  };

  const box = selected && frameBox(selected);
  // The toolbar sits above the selection, or below it when there is no room above.
  const toolbarTop = box && (box.y * scale > 52 ? box.y * scale - 46 : (box.y + box.height) * scale + 10);

  return (
    <div
      className="design-canvas"
      style={{ width: page.width * scale, height: paperHeight * zoom, '--z': zoom }}
      onPointerDown={(event) => !event.target.closest('.paper__el, .canvas-toolbar') && onSelect(null)}
      onDragOver={(event) => {
        if ([...event.dataTransfer.types].includes(ADD_MIME)) {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
        }
      }}
      onDrop={(event) => {
        const id = event.dataTransfer.getData(ADD_MIME);
        if (!id) return;
        event.preventDefault();
        onDrop(id, pointFromEvent(event));
      }}
    >
      <div className="design-canvas__scaler" style={{ transform: `scale(${zoom})` }}>
        <Paper
          design={design}
          business={business}
          bill={bill}
          mode="design"
          frameProps={frameProps}
          editingId={editingId}
          onEditDone={onEditDone}
          paperRef={paperRef}
        >
          {selected && !editingId && (
            <div className={`selection${selected.locked ? ' is-locked' : ''}`} style={{ left: pt(box.x), top: pt(box.y), width: pt(box.width), height: pt(box.height) }}>
              {handlesFor(selected).map((handle) => (
                <span key={handle} className={`selection__handle selection__handle--${handle}`} onPointerDown={startResize(selected, handle)} />
              ))}
            </div>
          )}
          {guides.map((guide) => (
            <span
              key={`${guide.vertical}-${guide.position}`}
              className={`guide guide--${guide.vertical ? 'v' : 'h'}`}
              style={guide.vertical ? { left: pt(guide.position) } : { top: pt(guide.position) }}
            />
          ))}
        </Paper>
      </div>

      {selected && !editingId && guides.length === 0 && (
        <div className="canvas-toolbar" style={{ left: Math.max(0, box.x * scale), top: toolbarTop }}>
          {canType(selected) && !selected.locked && (
            <Tooltip side="top" content="Type words right on the page">
              <button type="button" aria-label="Edit text" onClick={() => onStartEditing(selected.id)}>
                <PenLine size={16} />
              </button>
            </Tooltip>
          )}
          <Tooltip side="top" content="Open settings for this item">
            <button type="button" aria-label="Style and settings" className="canvas-toolbar__props" onClick={onShowProperties}>
              <SlidersHorizontal size={16} />
            </button>
          </Tooltip>
          <Tooltip side="top" content="Make a copy (Ctrl+D)">
            <button type="button" aria-label="Duplicate" onClick={() => onAction('duplicate')}>
              <Copy size={16} />
            </button>
          </Tooltip>
          <Tooltip side="top" content="Remove from bill (Del)">
            <button type="button" aria-label="Delete" className="is-danger" onClick={() => onAction('delete')}>
              <Trash2 size={16} />
            </button>
          </Tooltip>
        </div>
      )}
    </div>
  );
}
