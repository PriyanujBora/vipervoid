import { useLayoutEffect, useRef, useState } from 'react';
import { ImageIcon } from 'lucide-react';
import BlankSpot from './BlankSpot';
import EditableText from './EditableText';
import ItemsTable from './ItemsTable';
import SignatureSpot from './SignatureSpot';
import TextBox from './TextBox';
import TotalsBlock from './TotalsBlock';
import { BUSINESS_FIELDS, frameBox, PX_PER_PT } from '../../utils/design';
import { amountInWords } from '../../utils/amount-words';
import { blankDisplay, pt, textStyle } from './styles';

const DASH = { solid: 'solid', dashed: 'dashed', dotted: 'dotted' };

// The text a linked business detail prints: "GSTIN: 18AB…", or nothing while it is empty.
const businessText = (element, business, mode) => {
  const { label, field } = BUSINESS_FIELDS[element.source];
  const detail = business?.[field];
  if (detail) return `${element.text}${detail}`;
  return mode === 'design' ? `${element.text}[${label}]` : '';
};

/**
 * One bill page, drawn in HTML at its real size in points. The same component shows the template
 * editor's page, the page being filled in, a saved bill, thumbnails, the PDF and the printout.
 *
 * @param design    the template design
 * @param business  the business details that linked text and the logo show
 * @param bill      { values, total } from computeBill
 * @param mode      'design' | 'fill' | 'view'
 * @param input     fill: what has been typed, keyed like bill.values
 * @param fill      fill: { inline, onBlank, onRows, onDiscount, onTap, active, errors, customers, savedItems, onPickCustomer,
 *                  onSignature, onSignatureFile }
 * @param frameProps   design: extra props for each element's frame (select, drag)
 * @param editingId    design: the element being typed into on the page
 * @param onEditDone   design: (element, text | null) when typing on the page ends
 */
export default function Paper({ design, business, bill, mode, input, fill, frameProps, editingId, onEditDone, paperRef, children }) {
  const { page } = design;
  const currency = design.settings?.currency ?? 'INR';
  const values = bill?.values ?? {};
  const items = design.elements.find((element) => element.type === 'items');
  const itemsRef = useRef(null);
  const [extra, setExtra] = useState(0);

  // A table with more rows than its space pushes everything below it down, and the page gets longer.
  useLayoutEffect(() => {
    const node = itemsRef.current;
    if (!node || !items) {
      setExtra(0);
      return undefined;
    }
    const measure = () => setExtra(Math.max(0, Math.round((node.offsetHeight / PX_PER_PT - items.height) * 10) / 10));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [items]);

  const below = items ? items.y + items.height - 0.5 : Infinity;

  const body = (element) => {
    if (editingId === element.id && (element.type === 'text' || element.type === 'blank')) {
      return (
        <EditableText
          initial={element.type === 'text' ? element.text : element.label}
          style={textStyle(element)}
          onDone={(text) => onEditDone(element, text)}
        />
      );
    }

    switch (element.type) {
      case 'text':
        return <TextBox element={element} text={element.source ? businessText(element, business, mode) : element.text} />;
      case 'blank': {
        // A calculated spot is read-only: what the other spots work out is what it shows.
        if (element.kind === 'calc') {
          const shown = blankDisplay(element, values[element.id], currency);
          const text = shown ? `${element.prefix}${shown}` : mode === 'fill' ? '' : `${element.prefix}${element.label}`;
          return <TextBox element={element} text={text} hint={mode === 'design' && !shown} />;
        }
        if (mode === 'fill') return <BlankSpot element={element} raw={input?.[element.id]} value={values[element.id]} currency={currency} fill={fill} />;
        if (mode === 'design') return <TextBox element={element} text={`${element.prefix}${element.defaultValue || element.label}`} hint />;
        return (
          <TextBox element={element} text={blankDisplay(element, values[element.id], currency) && `${element.prefix}${blankDisplay(element, values[element.id], currency)}`} />
        );
      }
      case 'items':
        return <ItemsTable element={element} rows={values[element.id]} raw={input?.[element.id]} mode={mode} fill={fill} />;
      case 'totals':
        return <TotalsBlock element={element} totals={values[element.id]} raw={input?.[element.id]} currency={currency} mode={mode} fill={fill} />;
      case 'words': {
        const total = bill?.total;
        const words = total ? amountInWords(total, currency) : mode === 'design' ? 'Rupees … Only' : '';
        return <TextBox element={element} text={words && `${element.prefix}${words}`} hint={mode === 'design' && !total} />;
      }
      case 'rect':
        return (
          <div
            className="paper__fill"
            style={{
              background: element.fill ?? 'transparent',
              border: element.stroke ? `${pt(element.strokeWidth)} solid ${element.stroke}` : 'none',
              borderRadius: pt(element.radius),
            }}
          />
        );
      case 'line': {
        const border = `${pt(element.strokeWidth)} ${DASH[element.dash]} ${element.stroke}`;
        return <div className="paper__fill" style={element.vertical ? { borderLeft: border } : { borderTop: border }} />;
      }
      case 'image': {
        // A bill's own signature ('none' = left off) wins over the saved one.
        const signature = element.source === 'business.signature';
        const override = signature ? values[element.id] : undefined;
        let src = element.src;
        if (element.source === 'business.logo') src = business?.logo;
        if (signature) src = override === 'none' ? null : override || business?.signature;
        if (signature && mode === 'fill') return <SignatureSpot element={element} src={src} hasSaved={Boolean(business?.signature)} fill={fill} />;
        if (src) return <div className="paper__fill paper__image" style={{ backgroundImage: `url("${src}")` }} />;
        if (mode !== 'design') return null;
        return (
          <div className="paper__fill paper__image-empty">
            <ImageIcon size={16} />
            <span>{signature ? 'Your signature' : element.source ? 'Your logo' : 'Picture'}</span>
          </div>
        );
      }
      default:
        return null;
    }
  };

  return (
    <div ref={paperRef} className={`paper paper--${mode}`} style={{ width: pt(page.width), height: pt(page.height + extra), background: page.background }}>
      {design.elements.map((element) => {
        const box = frameBox(element);
        const shift = element !== items && element.y >= below ? extra : 0;
        const grows = element.type === 'items' || element.type === 'totals';
        const style = {
          left: pt(box.x),
          top: pt(box.y + shift),
          width: pt(box.width),
          [grows ? 'minHeight' : 'height']: pt(box.height),
          opacity: element.opacity,
        };
        return (
          <div
            key={element.id}
            ref={element === items ? itemsRef : undefined}
            data-el={element.id}
            className={`paper__el paper__el--${element.type}`}
            style={style}
            {...frameProps?.(element)}
          >
            {body(element)}
          </div>
        );
      })}
      {children}
    </div>
  );
}
