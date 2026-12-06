import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowUpToLine,
  Bold,
  Check,
  Copy,
  ImagePlus,
  Italic,
  Lock,
  LockOpen,
  Plus,
  Trash2,
  Underline,
  X,
} from 'lucide-react';
import Tooltip from '../ui/Tooltip';
import { ColorPicker, IconToggles, NumberInput, Row, Section, Select, Switch } from './controls';
import { CALC_OPERATIONS, CALC_SYMBOLS, calcFieldIds, calcPreview, calcSpotName, calcUses, defaultCalc, isNumericSpot } from '../../utils/calc';
import { BLANK_OPTIONS, blankOption, BUSINESS_FIELDS, describeElement, FONTS } from '../../utils/design';

const FONT_OPTIONS = FONTS.map((font) => ({ value: font, label: font }));
const STYLE_OPTIONS = [
  { value: 'bold', icon: Bold, label: 'Bold' },
  { value: 'italic', icon: Italic, label: 'Italic' },
  { value: 'underline', icon: Underline, label: 'Underline' },
];
const ALIGN_OPTIONS = [
  { value: 'left', icon: AlignLeft, label: 'Align left' },
  { value: 'center', icon: AlignCenter, label: 'Centre' },
  { value: 'right', icon: AlignRight, label: 'Align right' },
];
const DASH_OPTIONS = [
  { value: 'solid', label: 'Solid' },
  { value: 'dashed', label: 'Dashed' },
  { value: 'dotted', label: 'Dotted' },
];
// GST is split equally into CGST and SGST on a bill within a state.
const GST_RATES = [5, 12, 18];

// When a user renames a Smart Math box ("Qty" → "No. of Units"), keep its printed prefix ("Qty: " → "No. of Units: ")
// in step unless they deliberately wrote a different custom prefix.
const labelWithPrefix = (spot, nextLabel) => {
  const oldAuto = `${(spot.label ?? '').trim()}: `;
  const currentPrefix = spot.prefix ?? '';
  if (currentPrefix === '' || currentPrefix === oldAuto) {
    const trimmed = nextLabel.trim();
    return { label: nextLabel, prefix: trimmed ? `${trimmed}: ` : '' };
  }
  return { label: nextLabel };
};

function TextStyle({ element, set }) {
  return (
    <Section title="Text Look & Size">
      <Row label="Font">
        <Select label="Font" value={element.fontFamily} options={FONT_OPTIONS} onChange={set('fontFamily')} />
      </Row>
      <Row label="Text size">
        <NumberInput label="Size" value={element.fontSize} min={4} max={200} step={0.5} onChange={set('fontSize')} suffix="pt" />
      </Row>
      <Row label="Alignment">
        <IconToggles label="Style" options={STYLE_OPTIONS} isOn={(key) => element[key]} onToggle={(key) => set(key)(!element[key])} />
        <IconToggles label="Align" options={ALIGN_OPTIONS} isOn={(align) => element.align === align} onToggle={set('align')} />
      </Row>
      <span className="prop__label">Text colour</span>
      <ColorPicker label="Colour" value={element.color} onChange={set('color')} />
      <Switch label="Shrink long text to fit box" checked={element.autoFit} onChange={set('autoFit')} />
    </Section>
  );
}

function TableStyle({ element, set }) {
  return (
    <Section title="Colours & Font" collapsible defaultOpen={false}>
      <Row label="Font">
        <Select label="Font" value={element.fontFamily} options={FONT_OPTIONS} onChange={set('fontFamily')} />
      </Row>
      <Row label="Size">
        <NumberInput label="Size" value={element.fontSize} min={5} max={40} step={0.5} onChange={set('fontSize')} suffix="pt" />
      </Row>
      <span className="prop__label">Text colour</span>
      <ColorPicker label="Text colour" value={element.color} onChange={set('color')} />
      {element.type === 'items' ? (
        <>
          <span className="prop__label">Heading background</span>
          <ColorPicker label="Heading background" value={element.headerFill} allowNone onChange={set('headerFill')} />
          <span className="prop__label">Heading text</span>
          <ColorPicker label="Heading text" value={element.headerColor} onChange={set('headerColor')} />
          <span className="prop__label">Lines</span>
          <ColorPicker label="Lines" value={element.lineColor} onChange={set('lineColor')} />
        </>
      ) : (
        <>
          <span className="prop__label">Total background</span>
          <ColorPicker label="Total background" value={element.totalFill} allowNone onChange={set('totalFill')} />
          <span className="prop__label">Total text</span>
          <ColorPicker label="Total text" value={element.totalColor} onChange={set('totalColor')} />
        </>
      )}
    </Section>
  );
}

function ItemsSettings({ element, set, change }) {
  const { columns, labels } = element;
  const operation = element.operation ?? 'multiply';
  const symbol = CALC_SYMBOLS[operation] ?? '×';
  const setLabel = (key) => (event) => change({ labels: { ...labels, [key]: event.target.value } }, `labels.${key}`);
  const setRows = (defaultRows) => change({ defaultRows }, 'defaultRows');
  const priceKey = columns.rate ? 'rate' : 'amount';

  const formulaText = columns.rate
    ? columns.qty
      ? `${labels.qty || 'Qty'} ${symbol} ${labels.rate || 'Rate'}`
      : `${labels.rate || 'Rate'}`
    : 'Typed directly on each bill';

  return (
    <>
      <Section title="Smart Math & Columns">
        <p className="prop__hint">Works just like a Smart Math Box for every row in the table.</p>
        <div className="calc-formula-card">
          <span className="calc-formula-card__label">How each row calculates</span>
          <strong className="calc-formula-card__expr">
            {labels.amount || 'Amount'} = <span className="calc-preview">{formulaText}</span>
          </strong>
        </div>
        <Switch
          label="Auto-calculate row amount"
          hint={`Use ${labels.qty || 'Qty'} and ${labels.rate || 'Rate'} to work out ${labels.amount || 'Amount'}`}
          checked={columns.rate}
          onChange={(rate) => set('columns')({ qty: rate ? true : false, rate })}
        />
        {columns.rate && (
          <>
            <Row label="Math to do">
              <Select label="Operation" value={operation} options={CALC_OPERATIONS} onChange={set('operation')} />
            </Row>
            <Switch
              label={`Show ${labels.qty || 'Qty'} column`}
              hint="Turn off if you only need a single Rate column"
              checked={columns.qty}
              onChange={(qty) => set('columns')({ ...columns, qty })}
            />
          </>
        )}
      </Section>

      <Section title="Column Labels (Type your own names)">
        <p className="prop__hint">Starts as Item, Qty, Rate &amp; Amount — type any heading names you want below.</p>
        <Row label="Item column">
          <input
            className="input input--sm"
            value={labels.description}
            placeholder="e.g. Item, Particulars"
            maxLength={40}
            aria-label="Title of the description column"
            onChange={setLabel('description')}
          />
        </Row>
        {columns.rate && columns.qty && (
          <Row label="1st math label">
            <input
              className="input input--sm"
              value={labels.qty}
              placeholder="e.g. Qty, No. of Units"
              maxLength={40}
              aria-label="Title of the qty column"
              onChange={setLabel('qty')}
            />
          </Row>
        )}
        {columns.rate && (
          <Row label="2nd math label">
            <input
              className="input input--sm"
              value={labels.rate}
              placeholder="e.g. Rate, Unit Price"
              maxLength={40}
              aria-label="Title of the rate column"
              onChange={setLabel('rate')}
            />
          </Row>
        )}
        <Row label="Result label">
          <input
            className="input input--sm"
            value={labels.amount}
            placeholder="e.g. Amount, Total"
            maxLength={40}
            aria-label="Title of the amount column"
            onChange={setLabel('amount')}
          />
        </Row>
      </Section>

      <Section title="Rows every bill starts with">
        <p className="prop__hint">For fixed charges you bill every time, like Rent and Water. Leave empty to start each bill blank.</p>
        {element.defaultRows.map((row, index) => (
          <div key={index} className="mini-row">
            <input
              className="input input--sm"
              value={row.description}
              placeholder="Item name"
              maxLength={200}
              onChange={(event) => setRows(element.defaultRows.map((other, i) => (i === index ? { ...other, description: event.target.value } : other)))}
            />
            <NumberInput
              label={labels[priceKey]}
              value={row[priceKey] ?? NaN}
              min={0}
              onChange={(value) => setRows(element.defaultRows.map((other, i) => (i === index ? { ...other, [priceKey]: value } : other)))}
            />
            <button type="button" className="icon-button" aria-label="Remove row" onClick={() => setRows(element.defaultRows.filter((_, i) => i !== index))}>
              <X size={15} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          disabled={element.defaultRows.length >= 50}
          onClick={() => setRows([...element.defaultRows, { description: '', qty: null, rate: null, amount: null }])}
        >
          <Plus size={14} /> Add a starting row
        </button>
      </Section>
      <TableStyle element={element} set={set} />
    </>
  );
}

function CalcSettings({ element, design, change, updateOther }) {
  const calc = element.calc ?? { operation: 'multiply', terms: [] };
  const terms = calc.terms ?? [];
  // Spots it can read: numbers, amounts and calculated spots that don't themselves use this one.
  const usable = design.elements.filter(
    (other) => isNumericSpot(other) && other.id !== element.id && !calcUses(other, element.id, design)
  );
  const fieldOptions = usable.map((other) => ({ value: other.id, label: calcSpotName(other) }));

  const setCalc = (patch) => change({ calc: { ...calc, ...patch } }, 'calc');
  const setTerm = (index, term) => setCalc({ terms: terms.map((current, i) => (i === index ? term : current)) });
  const addTerm = () => {
    if (terms.length >= 8) return;
    const unused = usable.find((other) => !terms.some((term) => term.kind === 'field' && term.id === other.id));
    setCalc({ terms: [...terms, unused ? { kind: 'field', id: unused.id } : { kind: 'value', value: 0, percent: false }] });
  };
  const removeTerm = (index) => setCalc({ terms: terms.filter((_, i) => i !== index) });
  // Ids are letters, digits, - and _, so this can't be mistaken for a spot.
  const NUMBER = '#number';
  const symbol = CALC_SYMBOLS[calc.operation] ?? '×';
  const preview = calcPreview(element, design);

  // The spots used in this calculation, so the user can rename "Qty", "Rate" and "Amount" all in one place.
  const fieldSpots = terms
    .map((term, index) => (term.kind === 'field' ? { index, spot: design.elements.find((other) => other.id === term.id) } : null))
    .filter((entry) => entry?.spot);

  return (
    <>
      <Section title="Labels (Type your own names)">
        <p className="prop__hint">Starts as Qty, Rate &amp; Amount — type your own label names (like Unit Price, No. of Units, Total) below.</p>
        {fieldSpots.map(({ index, spot }, order) => (
          <Row key={spot.id} label={order === 0 ? '1st box label' : order === 1 ? '2nd box label' : `Box ${index + 1} label`}>
            <input
              className="input input--sm"
              value={spot.label}
              maxLength={80}
              placeholder={order === 0 ? 'e.g. Qty, Units' : 'e.g. Rate, Unit Price'}
              aria-label={`Label for box ${order + 1}`}
              onChange={(event) => updateOther?.(spot.id, labelWithPrefix(spot, event.target.value), 'label')}
            />
          </Row>
        ))}
        <Row label="Result label">
          <input
            className="input input--sm"
            value={element.label}
            maxLength={80}
            placeholder="e.g. Amount, Total"
            aria-label="Label for calculated result"
            onChange={(event) => change(labelWithPrefix(element, event.target.value), 'label')}
          />
        </Row>
      </Section>

      <Section title="Calculation">
        <p className="prop__hint">Choose what math to do and which boxes on the bill to use. The answer fills in automatically.</p>
        {preview && (
          <div className="calc-formula-card">
            <span className="calc-formula-card__label">How it calculates</span>
            <strong className="calc-formula-card__expr">
              {element.label || 'Amount'} = <span className="calc-preview">{preview}</span>
            </strong>
          </div>
        )}
        <Row label="Math to do">
          <Select label="Operation" value={calc.operation} options={CALC_OPERATIONS} onChange={(operation) => setCalc({ operation })} />
        </Row>
        {terms.map((term, index) => {
          const options = [...fieldOptions, { value: NUMBER, label: 'Type a fixed number…' }];
          // A spot that was deleted or would make the calculation use itself stays visible as missing.
          if (term.kind === 'field' && !fieldOptions.some((option) => option.value === term.id)) {
            options.unshift({ value: term.id, label: 'Missing spot', disabled: true });
          }
          return (
            <div key={index} className="calc-step">
              {index > 0 && (
                <div className="calc-operator" aria-hidden="true">
                  <span>{symbol}</span>
                </div>
              )}
              <div className="calc-term">
                <div className="calc-term__row">
                  <Select
                    label={`Box or number ${index + 1}`}
                    value={term.kind === 'value' ? NUMBER : term.id}
                    options={options}
                    onChange={(value) =>
                      setTerm(index, value === NUMBER ? { kind: 'value', value: 0, percent: false } : { kind: 'field', id: value })
                    }
                  />
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remove term ${index + 1}`}
                    disabled={terms.length <= 2}
                    onClick={() => removeTerm(index)}
                  >
                    <X size={15} />
                  </button>
                </div>
                {term.kind === 'value' && (
                  <div className="calc-term__row">
                    <NumberInput
                      label={`Number for term ${index + 1}`}
                      value={term.value}
                      step={0.01}
                      onChange={(value) => setTerm(index, { ...term, value })}
                    />
                    <button
                      type="button"
                      className={`chip${term.percent ? ' is-on' : ''}`}
                      aria-pressed={term.percent}
                      title="Take this number as a percentage"
                      onClick={() => setTerm(index, { ...term, percent: !term.percent })}
                    >
                      % Percentage
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div className="calc-actions">
          <button type="button" className="btn btn--secondary btn--sm" disabled={terms.length >= 8} onClick={addTerm}>
            <Plus size={14} /> Add another box or number
          </button>
        </div>
        <Row label="Show as">
          <Select
            label="Show as"
            value={element.format ?? 'amount'}
            options={[
              { value: 'amount', label: 'Money (₹)' },
              { value: 'number', label: 'Plain number' },
            ]}
            onChange={(format) => change({ format }, 'format')}
          />
        </Row>
        {usable.length === 0 && <p className="prop__hint">Add a Money Box or Number Box from the left panel first, then pick it here.</p>}
      </Section>
    </>
  );
}

function TotalsSettings({ element, set, change }) {
  const setTaxes = (taxes) => change({ taxes }, 'taxes');
  const setLabel = (key) => (event) => change({ labels: { ...element.labels, [key]: event.target.value } }, `labels.${key}`);
  return (
    <>
      <Section title="Lines to Show">
        <Switch label="Subtotal" checked={element.subtotal} onChange={set('subtotal')} />
        <Switch label="Discount" hint="Lets you type a discount on each bill" checked={element.discount} onChange={set('discount')} />
        <Switch label="Round off" hint="Rounds final total to the nearest rupee" checked={element.roundOff} onChange={set('roundOff')} />
        <Row label="Total label">
          <input className="input input--sm" value={element.labels.total} maxLength={40} onChange={setLabel('total')} />
        </Row>
      </Section>
      <Section title="GST & Taxes">
        {element.taxes.length === 0 && <p className="prop__hint">No tax added. Click a button below if you charge GST.</p>}
        {element.taxes.map((tax, index) => (
          <div key={index} className="mini-row">
            <input
              className="input input--sm"
              value={tax.label}
              maxLength={40}
              onChange={(event) => setTaxes(element.taxes.map((other, i) => (i === index ? { ...other, label: event.target.value } : other)))}
            />
            <NumberInput
              label="Percent"
              value={tax.percent}
              min={0}
              max={100}
              step={0.5}
              suffix="%"
              onChange={(percent) => setTaxes(element.taxes.map((other, i) => (i === index ? { ...other, percent } : other)))}
            />
            <button type="button" className="icon-button" aria-label="Remove tax" onClick={() => setTaxes(element.taxes.filter((_, i) => i !== index))}>
              <X size={15} />
            </button>
          </div>
        ))}
        <div className="chips">
          {GST_RATES.map((rate) => (
            <button
              key={rate}
              type="button"
              className="chip"
              disabled={element.taxes.length > 3}
              onClick={() =>
                setTaxes([
                  ...element.taxes,
                  { label: `CGST ${rate / 2}%`, percent: rate / 2 },
                  { label: `SGST ${rate / 2}%`, percent: rate / 2 },
                ])
              }
            >
              + GST {rate}%
            </button>
          ))}
          <button type="button" className="chip" disabled={element.taxes.length >= 5} onClick={() => setTaxes([...element.taxes, { label: 'Tax', percent: 0 }])}>
            + Custom tax
          </button>
        </div>
      </Section>
      <TableStyle element={element} set={set} />
    </>
  );
}

/**
 * The settings of the selected element, shown in the slide-out edit drawer.
 * `change(patch, key)` updates it (key names the undo step),
 * `updateOther(id, patch, key)` updates a linked spot (e.g. renaming Qty / Rate from inside the Smart Math Box),
 * `onAction(name)` runs duplicate / delete / lock / front / back.
 */
export default function Properties({ element, design, business, change, updateOther, onAction, onPickPicture, onClose }) {
  const set = (key) => (value) => change({ [key]: value }, key);
  const option = element.type === 'blank' ? blankOption(element) : null;
  const usedRoles = new Set(design.elements.filter((other) => other.id !== element.id && other.role).map((other) => other.role));
  const canCalc = design.elements.some((other) => isNumericSpot(other) && other.id !== element.id);
  // A spot a calculation reads has to stay a number.
  const usedBy = design.elements.filter((other) => other.id !== element.id && other.kind === 'calc' && calcFieldIds(other).includes(element.id));
  const keepNumber = usedBy.length > 0;
  const parentCalc = usedBy[0] ?? null;
  const info = describeElement(element);

  return (
    <div className="props">
      <div className="props__head">
        <div className="props__head-row">
          <h2>{info.title}</h2>
          {onClose && (
            <button type="button" className="btn btn--secondary btn--sm props__done" onClick={onClose}>
              <Check size={14} /> Done
            </button>
          )}
        </div>
        {info.subtitle && <p className="prop__hint">{info.subtitle}</p>}
      </div>

      {element.type === 'text' &&
        (element.source ? (
          <Section title="What This Shows">
            <p className="prop__hint">
              Shows your {BUSINESS_FIELDS[element.source].label.toLowerCase()} from Settings
              {business?.[BUSINESS_FIELDS[element.source].field] ? '' : ' (not filled in yet in Settings, so nothing is printed)'}.
            </p>
            <Row label="Words in front">
              <input className="input input--sm" value={element.text} maxLength={60} placeholder="e.g. GSTIN: " onChange={(event) => change({ text: event.target.value }, 'text')} />
            </Row>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => change({ source: null, text: `${element.text}${business?.[BUSINESS_FIELDS[element.source].field] ?? ''}` })}
            >
              Type custom words instead
            </button>
          </Section>
        ) : (
          <Section title="Words on the Page">
            <textarea className="input" rows={3} value={element.text} maxLength={5000} onChange={(event) => change({ text: event.target.value }, 'text')} />
            <p className="prop__hint">Tip: You can also double-click text right on the bill to type.</p>
          </Section>
        ))}

      {element.type === 'blank' && element.kind === 'calc' && (
        <CalcSettings element={element} design={design} change={change} updateOther={updateOther} />
      )}

      {element.type === 'blank' && (
        <Section title="Box Settings">
          <Row label="Type of box">
            <Select
              label="What goes here?"
              value={option?.value ?? 'text'}
              options={BLANK_OPTIONS.map((candidate) => ({
                ...candidate,
                disabled:
                  (candidate.role && usedRoles.has(candidate.role)) ||
                  (candidate.kind === 'calc' && !canCalc && element.kind !== 'calc') ||
                  (keepNumber && candidate.kind !== 'amount' && candidate.kind !== 'number' && candidate.kind !== element.kind),
              }))}
              onChange={(value) => {
                const picked = BLANK_OPTIONS.find((candidate) => candidate.value === value);
                // A calculated spot needs its first terms; anything else is filled in by hand again.
                change(picked.kind === 'calc' ? { kind: picked.kind, role: picked.role, calc: element.calc ?? defaultCalc(design, element.id) } : { kind: picked.kind, role: picked.role, calc: null });
              }}
            />
          </Row>
          {keepNumber && (
            <p className="prop__hint">
              Used by {usedBy.map((other) => `“${other.label || 'a calculated spot'}”`).join(', ')}. It stays an amount or a number.
            </p>
          )}
          <Row label={element.kind === 'calc' ? 'Result label' : 'Box label'}>
            <input
              className="input input--sm"
              value={element.label}
              maxLength={80}
              placeholder={element.kind === 'calc' ? 'e.g. Amount, Total' : 'e.g. Qty, Rate, or hint'}
              onChange={(event) => change(keepNumber || element.kind === 'calc' ? labelWithPrefix(element, event.target.value) : { label: event.target.value }, 'label')}
            />
          </Row>
          {!element.role && element.kind !== 'calc' && (
            <Row label="Starts with">
              <input className="input input--sm" value={element.defaultValue} maxLength={500} placeholder="Empty" onChange={(event) => change({ defaultValue: event.target.value }, 'defaultValue')} />
            </Row>
          )}
          <Row label="Words in front">
            <input className="input input--sm" value={element.prefix} maxLength={60} placeholder="e.g. Qty: or Phone: " onChange={(event) => change({ prefix: event.target.value }, 'prefix')} />
          </Row>
          {element.role === 'billNumber' && <p className="prop__hint">Numbered automatically when a bill is saved.</p>}
          {element.role?.startsWith('customer') && <p className="prop__hint">Picking a saved customer on a bill fills this in automatically.</p>}
        </Section>
      )}

      {element.type === 'blank' && element.kind !== 'calc' && parentCalc && updateOther && (
        <CalcSettings
          element={parentCalc}
          design={design}
          change={(patch, key) => updateOther(parentCalc.id, patch, key)}
          updateOther={(targetId, patch, key) => (targetId === element.id ? change(patch, key) : updateOther(targetId, patch, key))}
        />
      )}

      {element.type === 'words' && (
        <Section title="Amount in Words">
          <p className="prop__hint">Automatically writes out the bill&apos;s total in words: “Rupees One Thousand Only”.</p>
          <Row label="Words in front">
            <input className="input input--sm" value={element.prefix} maxLength={60} onChange={(event) => change({ prefix: event.target.value }, 'prefix')} />
          </Row>
        </Section>
      )}

      {(element.type === 'text' || element.type === 'blank' || element.type === 'words') && <TextStyle element={element} set={set} />}
      {element.type === 'items' && <ItemsSettings element={element} set={set} change={change} />}
      {element.type === 'totals' && <TotalsSettings element={element} set={set} change={change} />}

      {element.type === 'rect' && (
        <Section title="Box Look">
          <span className="prop__label">Background colour</span>
          <ColorPicker label="Fill" value={element.fill} allowNone onChange={set('fill')} />
          <span className="prop__label">Border colour</span>
          <ColorPicker label="Border" value={element.stroke} allowNone onChange={set('stroke')} />
          {element.stroke && (
            <Row label="Border width">
              <NumberInput label="Border width" value={element.strokeWidth} min={0} max={50} step={0.5} onChange={set('strokeWidth')} suffix="pt" />
            </Row>
          )}
          <Row label="Rounded corners">
            <NumberInput label="Corners" value={element.radius} min={0} max={500} onChange={set('radius')} suffix="pt" />
          </Row>
        </Section>
      )}

      {element.type === 'line' && (
        <Section title="Line Look">
          <ColorPicker label="Colour" value={element.stroke} onChange={set('stroke')} />
          <Row label="Thickness">
            <NumberInput label="Thickness" value={element.strokeWidth} min={0.25} max={20} step={0.25} onChange={set('strokeWidth')} suffix="pt" />
          </Row>
          <Row label="Style">
            <Select label="Style" value={element.dash} options={DASH_OPTIONS} onChange={set('dash')} />
          </Row>
          <Switch
            label="Vertical line (upright)"
            checked={element.vertical}
            onChange={(vertical) => change(vertical ? { vertical, height: element.width } : { vertical, width: element.height, height: 1 })}
          />
        </Section>
      )}

      {element.type === 'image' && (
        <Section title="Picture">
          {element.source === 'business.signature' ? (
            <p className="prop__hint">
              Your signature from Settings{business?.signature ? '' : ' (none saved yet: it can be added on the first bill)'}. It can be changed or
              left off on each bill.
            </p>
          ) : element.source ? (
            <>
              <p className="prop__hint">Shows your logo from Settings{business?.logo ? '' : ' (none uploaded yet)'}.</p>
              <button type="button" className="btn btn--secondary btn--sm" onClick={onPickPicture}>
                <ImagePlus size={15} /> Use another picture
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn--secondary btn--sm" onClick={onPickPicture}>
                <ImagePlus size={15} /> {element.src ? 'Replace picture' : 'Choose picture'}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => change({ source: 'business.logo', src: null })}>
                Show my logo instead
              </button>
            </>
          )}
        </Section>
      )}

      <Section title="Position & Layer (Advanced)" collapsible defaultOpen={false}>
        <div className="prop-grid">
          <Row label="Left (X)">
            <NumberInput label="X" value={element.x} onChange={set('x')} />
          </Row>
          <Row label="Top (Y)">
            <NumberInput label="Y" value={element.y} onChange={set('y')} />
          </Row>
          {!(element.type === 'line' && element.vertical) && (
            <Row label="Width">
              <NumberInput label="Width" value={element.width} min={1} onChange={set('width')} />
            </Row>
          )}
          {!(element.type === 'line' && !element.vertical) && (
            <Row label="Height">
              <NumberInput label="Height" value={element.height} min={0} onChange={set('height')} />
            </Row>
          )}
        </div>
        <Row label="Opacity">
          <NumberInput label="Opacity" value={Math.round(element.opacity * 100)} min={0} max={100} step={5} onChange={(value) => change({ opacity: value / 100 }, 'opacity')} suffix="%" />
        </Row>
        <div className="props__layer-row">
          <Tooltip side="top" content="Place on top of overlapping items">
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => onAction('front')}>
              <ArrowUpToLine size={15} /> Bring to front
            </button>
          </Tooltip>
          <Tooltip side="top" content="Place behind overlapping items">
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => onAction('back')}>
              <ArrowDownToLine size={15} /> Send to back
            </button>
          </Tooltip>
        </div>
      </Section>

      <div className="props__actions">
        <Tooltip side="top" content={element.locked ? 'Unlock so you can move or resize it' : 'Lock in place so it won’t move by accident'}>
          <button type="button" className="btn btn--ghost btn--sm" aria-label={element.locked ? 'Unlock' : 'Lock'} onClick={() => onAction('lock')}>
            {element.locked ? <Lock size={15} /> : <LockOpen size={15} />}
            {element.locked ? 'Unlock' : 'Lock'}
          </button>
        </Tooltip>
        <Tooltip side="top" content="Make a copy of this item on the page">
          <button type="button" className="btn btn--secondary btn--sm" aria-label="Duplicate" onClick={() => onAction('duplicate')}>
            <Copy size={15} /> Copy
          </button>
        </Tooltip>
        <Tooltip side="top" content="Remove this item from the bill">
          <button type="button" className="btn btn--danger-soft btn--sm" aria-label="Delete" onClick={() => onAction('delete')}>
            <Trash2 size={15} /> Remove
          </button>
        </Tooltip>
      </div>
    </div>
  );
}
