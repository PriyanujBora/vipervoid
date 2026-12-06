import { useEffect, useMemo, useRef, useState } from 'react';
import DiscardChanges from '../DiscardChanges';
import { useNavigate } from 'react-router';
import { ArrowLeft, Minus, MousePointerClick, Plus, Redo2, SlidersHorizontal, Undo2 } from 'lucide-react';
import AddPanel from './AddPanel';
import DesignerCanvas from './DesignerCanvas';
import PageProperties from './PageProperties';
import Properties from './Properties';
import { ADD_ITEMS, unavailable } from './add-items';
import Sheet from '../ui/Sheet';
import ThemeSwitch from '../ui/ThemeSwitch';
import Tooltip from '../ui/Tooltip';
import api from '../../api/api';
import useDesignHistory from '../../hooks/useDesignHistory';
import useElementWidth from '../../hooks/useElementWidth';
import useMediaQuery, { PHONE_QUERY } from '../../hooks/useMediaQuery';
import useToast from '../../hooks/useToast';
import { computeBill } from '../../utils/bill';
import { calcFieldIds } from '../../utils/calc';
import { describeElement, frameBox, initialBillValues, makeElement, newId, PX_PER_PT } from '../../utils/design';
import { fileToImageDataUrl } from '../../utils/image';
import { todayDay } from '../../utils/format';

const round = (value) => Math.round(value * 10) / 10;
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const isTyping = (target) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;

const numberLabel = ({ numberPrefix, numberPadding, nextNumber }) => `${numberPrefix}${String(nextNumber).padStart(numberPadding, '0')}`;

/**
 * The template editor: all components to add stay on the left, the bill page sits in the main
 * workspace, and the edit drawer glides out smoothly when you click an item on the page (or open
 * Page & Bill Numbers). Nothing is saved until Save; existing bills keep their original design.
 */
export default function Designer({ template, business }) {
  const navigate = useNavigate();
  const toast = useToast();
  const phone = useMediaQuery(PHONE_QUERY);
  const history = useDesignHistory(template.design);
  const { design, change, commit, cancel } = history;
  const { page } = design;

  const [meta, setMeta] = useState({
    name: template.name,
    numberPrefix: template.numberPrefix,
    numberPadding: template.numberPadding,
    nextNumber: template.nextNumber,
  });
  const [metaVersion, setMetaVersion] = useState(0);
  const [saved, setSaved] = useState({ design: template.design, metaVersion: 0, nextNumber: template.nextNumber });
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [pageOpen, setPageOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [zoomSetting, setZoomSetting] = useState(null); // null = fit the page in the window
  const [sheet, setSheet] = useState(null); // phone: 'add' | 'props'
  const [areaRef, areaWidth] = useElementWidth();
  const pictureInput = useRef(null);
  const pictureTarget = useRef(null); // { point } for a new picture, or { replaceId }
  const pictureRevision = useRef(0);
  const currentDesign = useRef(design);
  currentDesign.current = design;
  const clipboard = useRef(null);
  const savingRef = useRef(false);
  const mounted = useRef(false);
  const numberEdit = useRef(0);
  const lastSelectedRef = useRef(null);

  const dirty = design !== saved.design || metaVersion !== saved.metaVersion;
  // Fit the page's width, but never blow a narrow receipt up past 125%.
  const fitZoom = areaWidth ? clamp((areaWidth - (phone ? 24 : 64)) / (page.width * PX_PER_PT), 0.25, 1.25) : 1;
  const zoom = zoomSetting ?? fitZoom;
  const selected = design.elements.find((element) => element.id === selectedId) ?? null;
  if (selected) lastSelectedRef.current = selected;
  const drawerOpen = Boolean(selected) || pageOpen;
  const nextLabel = numberLabel(meta);
  // The page as a new bill would start: starting rows, totals, today's date.
  const bill = useMemo(() => computeBill(design, initialBillValues(design), { numberLabel: nextLabel, issueDate: todayDay() }), [design, nextLabel]);

  const closeDrawer = () => {
    setSelectedId(null);
    setPageOpen(false);
    setSheet(null);
  };

  // ----- elements -----

  const updateElement = (id, patch, options) =>
    change((current) => ({ ...current, elements: current.elements.map((element) => (element.id === id ? { ...element, ...patch } : element)) }), options);

  // A new element goes where it was dropped, or under the last thing added near the top; never off the page.
  const place = (element, point) => {
    const box = frameBox(element);
    const x = point ? point.x - box.width / 2 : (page.width - box.width) / 2;
    const y = point ? point.y - box.height / 2 : 40 + (design.elements.length % 10) * 18;
    return {
      ...element,
      x: round(clamp(x, 0, Math.max(0, page.width - box.width))),
      y: round(clamp(y, 0, Math.max(0, page.height - box.height))),
    };
  };

  const addElement = (element) => {
    change((current) => ({ ...current, elements: [...current.elements, element] }));
    setSelectedId(element.id);
    setPageOpen(false);
    setSheet(null);
  };

  const pickPicture = (target) => {
    pictureRevision.current += 1;
    pictureTarget.current = target;
    pictureInput.current.click();
  };

  const addPicture = async (file, target, revision) => {
    try {
      const { src, width, height } = await fileToImageDataUrl(file);
      if (!mounted.current || pictureRevision.current !== revision) return;
      if (target.replaceId) {
        const old = currentDesign.current.elements.find((element) => element.id === target.replaceId);
        if (!old) return;
        updateElement(target.replaceId, { src, source: null, height: round((old.width * height) / width) });
        return;
      }
      const scale = Math.min(1, 160 / Math.max(width, height));
      addElement(place(makeElement('image', { src, width: round(width * scale), height: round(height * scale) }), target.point));
    } catch (err) {
      if (mounted.current && pictureRevision.current === revision) toast(err.message, { tone: 'error' });
    }
  };

  const add = (id, point) => {
    const item = ADD_ITEMS[id];
    const reason = unavailable(item, design);
    if (reason) return toast(reason, { tone: 'info' });
    if (item.picture) return pickPicture({ point });

    // Clicking Smart Math Box places a ready-made Qty, Rate & Amount trio (Amount = Qty × Rate)
    // with editable labels, so it works out of the box and every label can be renamed in one place.
    if (item.id === 'calc') {
      const baseY = round(clamp(point ? point.y - 9 : 60 + (design.elements.length % 8) * 24, 16, Math.max(16, page.height - 80)));
      const narrow = page.width < 360;
      const qty = makeElement('blank', {
        kind: 'number',
        label: 'Qty',
        prefix: 'Qty: ',
        width: narrow ? Math.min(180, page.width - 24) : 110,
        height: 18,
        x: narrow ? 12 : round(Math.max(16, (page.width - 424) / 2)),
        y: baseY,
      });
      const rate = makeElement('blank', {
        kind: 'amount',
        label: 'Rate',
        prefix: 'Rate: ',
        width: narrow ? Math.min(180, page.width - 24) : 140,
        height: 18,
        x: narrow ? 12 : round(qty.x + qty.width + 12),
        y: narrow ? round(baseY + 24) : baseY,
      });
      const amount = makeElement('blank', {
        kind: 'calc',
        label: 'Amount',
        prefix: 'Amount: ',
        format: 'amount',
        bold: true,
        width: narrow ? Math.min(180, page.width - 24) : 150,
        height: 18,
        x: narrow ? 12 : round(rate.x + rate.width + 12),
        y: narrow ? round(baseY + 48) : baseY,
        calc: {
          operation: 'multiply',
          terms: [
            { kind: 'field', id: qty.id },
            { kind: 'field', id: rate.id },
          ],
        },
      });
      change((current) => ({ ...current, elements: [...current.elements, qty, rate, amount] }));
      setSelectedId(amount.id);
      setPageOpen(false);
      setSheet(null);
      toast('Added Qty, Rate & Amount (Qty × Rate). Type your own label names on the right.');
      return undefined;
    }

    const element = place(item.make(design), point);
    // Totals go under the items table by default.
    const table = design.elements.find((candidate) => candidate.type === 'items');
    if (!point && item.id === 'totals' && table) {
      addElement({ ...element, x: round(table.x + table.width - element.width), y: round(table.y + table.height + 8) });
      return undefined;
    }
    addElement(element);
    return undefined;
  };

  // A copy a little below and to the right. Things a template has only one of can't be copied.
  const addCopy = (element) => {
    if (unavailable({ role: element.role, single: ['items', 'totals'].includes(element.type) && element.type }, design)) {
      toast('A template can have only one of these', { tone: 'info' });
      return;
    }
    addElement({ ...element, id: newId(), x: element.x + 12, y: element.y + 12 });
  };

  const elementAction = (action, id = selectedId) => {
    const index = design.elements.findIndex((element) => element.id === id);
    if (index < 0) return;
    const element = design.elements[index];
    const moveTo = (to) =>
      change((current) => {
        const elements = current.elements.filter((other) => other.id !== id);
        elements.splice(to, 0, element);
        return { ...current, elements };
      });

    if (action === 'delete') {
      const usedBy = design.elements.find((other) => other.kind === 'calc' && other.id !== id && calcFieldIds(other).includes(id));
      if (usedBy) {
        toast(`“${usedBy.label || 'A calculated spot'}” uses this spot. Change that calculation first.`, { tone: 'info' });
        return;
      }
      change((current) => ({ ...current, elements: current.elements.filter((other) => other.id !== id) }));
      setSelectedId(null);
      setSheet(null);
    } else if (action === 'duplicate') {
      addCopy(element);
    } else if (action === 'lock') {
      updateElement(id, { locked: !element.locked });
    } else if (action === 'front') moveTo(design.elements.length - 1);
    else if (action === 'back') moveTo(0);
  };

  // Typing on the page edits a text's words or a blank's hint.
  const finishEditing = (element, text) => {
    setEditingId(null);
    if (text === null) return;
    updateElement(element.id, element.type === 'text' ? { text } : { label: text });
  };

  // ----- saving -----

  const changeMeta = (patch) => {
    if (Object.hasOwn(patch, 'nextNumber')) numberEdit.current += 1;
    setMeta((current) => ({ ...current, ...patch }));
    setMetaVersion((version) => version + 1);
  };

  const save = async () => {
    if (savingRef.current) return;
    if (!meta.name.trim()) return toast('Give the template a name', { tone: 'error' });
    const metaVersionAtSave = metaVersion;
    const numberEditAtSave = numberEdit.current;
    savingRef.current = true;
    setSaving(true);
    try {
      const body = { name: meta.name.trim(), design, numberPrefix: meta.numberPrefix.trim(), numberPadding: meta.numberPadding };
      // Only send the number when it was changed here; bills may have been made meanwhile.
      if (meta.nextNumber !== saved.nextNumber) body.nextNumber = meta.nextNumber;
      const updated = await api.put(`/templates/${template.id}`, body);
      if (!mounted.current) return;
      if (numberEdit.current === numberEditAtSave) setMeta((current) => ({ ...current, nextNumber: updated.nextNumber }));
      setSaved({ design, metaVersion: metaVersionAtSave, nextNumber: updated.nextNumber });
      toast('Template saved', { action: { label: 'Make a bill', onClick: () => navigate(`/bills/new/${template.id}`) } });
    } catch (err) {
      if (mounted.current) toast(err.message, { tone: 'error' });
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  };

  const leave = () => {
    navigate('/templates');
  };

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  // ----- keyboard -----

  // Attached once; always calls the latest handlers.
  const keyHandler = useRef(null);
  keyHandler.current = (event) => {
    if (event.defaultPrevented || event.isComposing || document.querySelector('[aria-modal="true"]')) return;
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (mod && key === 's') {
      event.preventDefault();
      if (!saving) save();
      return;
    }
    if (isTyping(event.target)) return;
    if (event.target.closest?.('button, a, [role="listbox"], [role="menu"]')) return;

    if (mod && (key === 'y' || (key === 'z' && event.shiftKey))) history.redo();
    else if (mod && key === 'z') history.undo();
    else if (mod && key === 'd' && selected) elementAction('duplicate');
    else if (mod && key === 'c' && selected) clipboard.current = selected;
    else if (mod && key === 'v' && clipboard.current) addCopy(clipboard.current);
    else if ((key === 'delete' || key === 'backspace') && selected) elementAction('delete');
    else if (key === 'escape') closeDrawer();
    else if (key === 'enter' && selected && !selected.locked && (selected.type === 'blank' || (selected.type === 'text' && !selected.source))) setEditingId(selected.id);
    else if (key.startsWith('arrow') && selected && !selected.locked) {
      const step = event.shiftKey ? 10 : 1;
      const dx = { arrowleft: -step, arrowright: step }[key] ?? 0;
      const dy = { arrowup: -step, arrowdown: step }[key] ?? 0;
      updateElement(selected.id, { x: round(selected.x + dx), y: round(selected.y + dy) }, { mergeKey: `nudge:${selected.id}` });
    } else return;
    event.preventDefault();
  };

  useEffect(() => {
    const listener = (event) => keyHandler.current(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  // Keep the last selected element rendered while the drawer slides closed so it doesn't flash.
  const shownElement = selected ?? (!pageOpen ? lastSelectedRef.current : null);
  const properties = shownElement ? (
    <Properties
      key={shownElement.id}
      element={shownElement}
      design={design}
      business={business}
      change={(patch, key) => updateElement(shownElement.id, patch, key ? { mergeKey: `${shownElement.id}:${key}` } : undefined)}
      updateOther={(otherId, patch, key) => updateElement(otherId, patch, key ? { mergeKey: `${otherId}:${key}` } : undefined)}
      onAction={elementAction}
      onPickPicture={() => pickPicture({ replaceId: shownElement.id })}
      onClose={closeDrawer}
    />
  ) : (
    <PageProperties
      design={design}
      meta={meta}
      nextNumberLabel={nextLabel}
      onPageChange={(patch) => change((current) => ({ ...current, page: { ...current.page, ...patch } }), { mergeKey: `page:${Object.keys(patch).join(',')}` })}
      onCurrencyChange={(currency) => change((current) => ({ ...current, settings: { ...current.settings, currency } }))}
      onMetaChange={changeMeta}
      onClose={closeDrawer}
    />
  );

  const selectedInfo = selected ? describeElement(selected) : null;

  return (
    <div className="designer">
      <title>{`${meta.name || 'Template'} · Invoice Maker`}</title>
      <DiscardChanges dirty={dirty} saving={saving} />
      <header className="designer__bar">
        <Tooltip side="bottom" content="Back to your templates">
          <button type="button" className="icon-button" aria-label="Back to templates" onClick={leave} disabled={saving}>
            <ArrowLeft size={20} />
          </button>
        </Tooltip>
        <input className="designer__name" value={meta.name} maxLength={100} aria-label="Template name" onChange={(event) => changeMeta({ name: event.target.value })} />
        <span className={`designer__status${dirty ? ' is-dirty' : ''}`}>{saving ? 'Saving…' : dirty ? 'Unsaved changes' : 'Saved'}</span>
        <div className="designer__tools">
          <ThemeSwitch compact />
          <span className="designer__divider" />
          {!phone && (
            <Tooltip side="bottom" content="Change paper size, currency, or starting bill number">
              <button
                type="button"
                className={`btn btn--ghost btn--sm designer__page-btn${pageOpen && !selected ? ' is-active' : ''}`}
                onClick={() => {
                  if (pageOpen && !selected) setPageOpen(false);
                  else {
                    setSelectedId(null);
                    setPageOpen(true);
                  }
                }}
              >
                <SlidersHorizontal size={15} />
                <span>Page &amp; Bill No.</span>
              </button>
            </Tooltip>
          )}
          <span className="designer__divider" />
          <span className="designer__history">
            <Tooltip side="bottom" content="Undo last change (Ctrl+Z)">
              <button type="button" className="icon-button" aria-label="Undo" disabled={!history.canUndo} onClick={history.undo}>
                <Undo2 size={18} />
              </button>
            </Tooltip>
            <Tooltip side="bottom" content="Redo change (Ctrl+Y)">
              <button type="button" className="icon-button" aria-label="Redo" disabled={!history.canRedo} onClick={history.redo}>
                <Redo2 size={18} />
              </button>
            </Tooltip>
          </span>
          <span className="designer__divider" />
          <span className="designer__zoom-tools">
            <Tooltip side="bottom" content="Zoom out">
              <button type="button" className="icon-button" aria-label="Zoom out" onClick={() => setZoomSetting(clamp(zoom / 1.2, 0.25, 3))}>
                <Minus size={16} />
              </button>
            </Tooltip>
            <Tooltip side="bottom" content="Reset zoom to fit the screen">
              <button type="button" className="designer__zoom" onClick={() => setZoomSetting(null)}>
                {Math.round(zoom * 100)}%
              </button>
            </Tooltip>
            <Tooltip side="bottom" content="Zoom in">
              <button type="button" className="icon-button" aria-label="Zoom in" onClick={() => setZoomSetting(clamp(zoom * 1.2, 0.25, 3))}>
                <Plus size={16} />
              </button>
            </Tooltip>
          </span>
        </div>
        <button type="button" className="btn btn--primary" disabled={saving || !dirty} onClick={save}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </header>

      <div className="designer__body">
        {!phone && (
          <aside className="designer__side designer__side--left">
            <AddPanel design={design} onAdd={(id) => add(id)} />
          </aside>
        )}

        <main
          ref={areaRef}
          className={`designer__stage${!phone && drawerOpen ? ' has-drawer' : ''}`}
          onPointerDown={(event) => {
            if (event.target === event.currentTarget || event.target.classList.contains('designer__guide')) {
              closeDrawer();
            }
          }}
        >
          <p className="designer__guide">
            <MousePointerClick size={15} />
            {selectedInfo ? (
              <span>
                Editing <strong>{selectedInfo.title}</strong> — drag it on the page to move, or adjust its settings in the panel on the right.
              </span>
            ) : (
              <span>
                {phone
                  ? 'Tap Add below to place items on your bill, or tap anything on the page to change it.'
                  : 'Click any item on the left to add it to your bill · Click anything on the page to edit or move it.'}
              </span>
            )}
          </p>
          <DesignerCanvas
            design={design}
            business={business}
            bill={bill}
            zoom={zoom}
            selectedId={selectedId}
            editingId={editingId}
            snap
            onSelect={(id) => {
              setSelectedId(id);
              if (id) setPageOpen(false);
              if (id !== editingId) setEditingId(null);
            }}
            onChange={updateElement}
            onCommit={commit}
            onCancel={cancel}
            onStartEditing={setEditingId}
            onEditDone={finishEditing}
            onDrop={add}
            onAction={elementAction}
            onShowProperties={() => (phone ? setSheet('props') : setPageOpen(true))}
          />
        </main>

        {!phone && (
          <aside
            className={`designer__drawer${drawerOpen ? ' is-open' : ''}`}
            aria-hidden={!drawerOpen}
            inert={!drawerOpen ? true : undefined}
          >
            {properties}
          </aside>
        )}
      </div>

      {phone && (
        <nav className="designer__dock">
          <button type="button" className="icon-button designer__dock-history" aria-label="Undo" disabled={!history.canUndo} onClick={history.undo}>
            <Undo2 size={18} />
          </button>
          <button type="button" className="icon-button designer__dock-history" aria-label="Redo" disabled={!history.canRedo} onClick={history.redo}>
            <Redo2 size={18} />
          </button>
          <button type="button" className="btn btn--primary" onClick={() => setSheet('add')}>
            <Plus size={18} /> Add to bill
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => setSheet('props')}>
            <SlidersHorizontal size={16} /> {selectedInfo ? selectedInfo.title : phone ? 'Page' : 'Page & Bill No.'}
          </button>
        </nav>
      )}
      <Sheet open={phone && sheet === 'add'} onClose={() => setSheet(null)} title="Add to your bill">
        <AddPanel design={design} onAdd={(id) => add(id)} />
      </Sheet>
      <Sheet open={phone && sheet === 'props'} onClose={() => setSheet(null)} title={selectedInfo ? selectedInfo.title : 'Page & Bill Numbers'} dim={false}>
        {properties}
      </Sheet>

      <input
        ref={pictureInput}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={(event) => {
          const file = event.target.files[0];
          event.target.value = '';
          if (file) addPicture(file, pictureTarget.current ?? {}, pictureRevision.current);
        }}
      />
    </div>
  );
}
