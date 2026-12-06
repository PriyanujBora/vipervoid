import { Check } from 'lucide-react';
import { NumberInput, Row, Section, Select, ColorPicker } from './controls';
import { CURRENCIES, PAGE_PRESETS, pagePreset } from '../../utils/design';

const CURRENCY_OPTIONS = CURRENCIES.map((currency) => ({ value: currency, label: currency }));

// Paper size, currency, and how bills from this template are numbered.
export default function PageProperties({ design, meta, nextNumberLabel, onPageChange, onCurrencyChange, onMetaChange, onClose }) {
  const { page } = design;
  const current = pagePreset(page);
  const landscape = page.width > page.height;

  return (
    <div className="props">
      <div className="props__head">
        <div className="props__head-row">
          <h2>Page &amp; Bill Numbers</h2>
          {onClose && (
            <button type="button" className="btn btn--secondary btn--sm props__done" onClick={onClose}>
              <Check size={14} /> Done
            </button>
          )}
        </div>
        <p className="prop__hint">Paper size, currency, and automatic bill numbering.</p>
      </div>

      <Section title="Paper Size & Currency">
        <div className="chips">
          {PAGE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`chip${current?.id === preset.id ? ' is-on' : ''}`}
              onClick={() =>
                onPageChange(landscape && !preset.receipt ? { width: preset.height, height: preset.width } : { width: preset.width, height: preset.height })
              }
            >
              {preset.label}
            </button>
          ))}
        </div>
        {!current?.receipt && (
          <div className="segmented segmented--sm" role="radiogroup" aria-label="Orientation">
            {['Portrait', 'Landscape'].map((label) => (
              <button
                key={label}
                type="button"
                role="radio"
                className="segmented__option"
                aria-checked={(label === 'Landscape') === landscape}
                onClick={() => (label === 'Landscape') !== landscape && onPageChange({ width: page.height, height: page.width })}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {current?.receipt && (
          <Row label="Length">
            <NumberInput label="Length" value={page.height} min={100} max={4800} step={10} onChange={(height) => onPageChange({ height })} suffix="pt" />
          </Row>
        )}
        {current?.receipt && <p className="prop__hint">The receipt roll gets longer by itself when a bill has more items.</p>}
        <span className="prop__label">Page colour</span>
        <ColorPicker label="Background" value={page.background} onChange={(background) => onPageChange({ background })} />
        <Row label="Currency">
          <Select label="Currency" value={design.settings.currency} options={CURRENCY_OPTIONS} onChange={onCurrencyChange} />
        </Row>
      </Section>

      <Section title="Automatic Bill Numbers">
        <Row label="Starts with">
          <input className="input input--sm" value={meta.numberPrefix} maxLength={20} onChange={(event) => onMetaChange({ numberPrefix: event.target.value })} />
        </Row>
        <Row label="Next number">
          <NumberInput label="Next number" value={meta.nextNumber} min={1} max={999999999} onChange={(nextNumber) => onMetaChange({ nextNumber: Math.round(nextNumber) })} />
        </Row>
        <p className="prop__hint">
          Your next saved bill will be <strong>{nextNumberLabel}</strong>. Moving from a paper bill book? Set the next number to where it left off.
        </p>
      </Section>

      <Section title="Keyboard Shortcuts" collapsible defaultOpen={false}>
        <dl className="shortcuts">
          <div>
            <dt>Double-click</dt>
            <dd>Type right on the page</dd>
          </div>
          <div>
            <dt>Ctrl + Z / Y</dt>
            <dd>Undo / redo</dd>
          </div>
          <div>
            <dt>Ctrl + D</dt>
            <dd>Copy selected item</dd>
          </div>
          <div>
            <dt>Ctrl + S</dt>
            <dd>Save template</dd>
          </div>
          <div>
            <dt>Delete</dt>
            <dd>Remove selected item</dd>
          </div>
          <div>
            <dt>Arrow keys</dt>
            <dd>Nudge position</dd>
          </div>
        </dl>
      </Section>
    </div>
  );
}
