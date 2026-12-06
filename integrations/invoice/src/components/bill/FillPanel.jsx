import { useEffect, useRef } from 'react';
import { ChevronLeft, Plus, Trash2, X } from 'lucide-react';
import DatePicker from '../ui/DatePicker';
import Dropdown from '../ui/Dropdown';
import Suggest from '../ui/Suggest';
import { monthOptions } from '../paper/BlankSpot';
import { formatAmount } from '../paper/styles';
import { EMPTY_ROW, typedAmount, withSavedItem } from '../../utils/bill-rows';
import { currencySymbol } from '../../utils/format';

/**
 * On a phone: one spot at a time in a panel at the bottom, with comfortable inputs, while the bill
 * above updates. Next / Back walk through every spot in reading order.
 */
export default function FillPanel({ spots, active, design, input, errors, currency, customers, savedItems, onActive, onBlank, onRows, onDiscount, onPickCustomer }) {
  const index = spots.findIndex((spot) => spot.id === active);
  const spot = spots[index];
  const element = design.elements.find((candidate) => candidate.id === active);
  const firstInput = useRef(null);
  const panel = useRef(null);

  // Each new spot gets the keyboard straight away.
  useEffect(() => {
    (firstInput.current ?? panel.current?.querySelector('.fill-panel__body button, .fill-panel__body input'))?.focus();
  }, [active]);

  if (!spot || !element) return null;

  const last = index === spots.length - 1;
  const next = () => onActive(last ? null : spots[index + 1].id);
  const enterGoesNext = (event) => {
    if (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') {
      event.preventDefault();
      next();
    }
  };

  let title;
  let body;

  if (spot.type === 'blank') {
    title = element.label || 'Fill in';
    const value = input[element.id] ?? '';
    const set = (next) => onBlank(element.id, next);
    const common = { ref: firstInput, className: 'input input--lg', value, onKeyDown: enterGoesNext, placeholder: element.label, 'aria-label': title };

    if (element.role === 'customerName') {
      body = (
        <Suggest
          {...common}
          inputRef={firstInput}
          onChange={set}
          options={customers.map((customer) => ({ key: customer.id, label: customer.name, detail: customer.phone, customer }))}
          onPick={(option) => onPickCustomer(option.customer)}
        />
      );
    } else if (element.kind === 'multiline') {
      body = <textarea {...common} rows={3} onChange={(event) => set(event.target.value)} />;
    } else if (element.kind === 'date') {
      body = <DatePicker value={value} onChange={set} label={element.label || 'Date'} size="lg" />;
    } else if (element.kind === 'month') {
      body = <Dropdown value={value} onChange={set} options={monthOptions()} label={element.label || 'Month'} placeholder="Choose a month" size="lg" />;
    } else if (element.kind === 'amount' || element.kind === 'number') {
      body = (
        <div className="input-group">
          {element.kind === 'amount' && <span className="input-group__addon">{currencySymbol(currency)}</span>}
          <input {...common} inputMode="decimal" onChange={(event) => set(event.target.value)} />
        </div>
      );
    } else {
      body = (
        <input
          {...common}
          type={element.kind === 'phone' ? 'tel' : 'text'}
          inputMode={element.kind === 'phone' ? 'tel' : undefined}
          onChange={(event) => set(event.target.value)}
        />
      );
    }
    if (errors[element.id]) body = [body, <p key="error" className="error-text">{errors[element.id]}</p>];
  } else if (spot.type === 'discount') {
    title = element.labels.discount;
    body = (
      <div className="input-group">
        <span className="input-group__addon">− {currencySymbol(currency)}</span>
        <input
          ref={firstInput}
          className="input input--lg"
          inputMode="decimal"
          placeholder="0"
          aria-label="Discount"
          value={input[element.id]?.discount ?? ''}
          onKeyDown={enterGoesNext}
          onChange={(event) => onDiscount(element.id, event.target.value)}
        />
      </div>
    );
  } else {
    title = 'Items';
    const rows = input[element.id] ?? [];
    const { columns, labels } = element;
    const setRows = (next) => onRows(element.id, next);
    const setCell = (rowIndex, key, value) => setRows(rows.map((row, i) => (i === rowIndex ? { ...row, [key]: value } : row)));
    const options = savedItems.map((item) => ({ key: item.id, label: item.description, detail: item.rate === null ? '' : formatAmount(item.rate), item }));

    body = (
      <div className="row-editors">
        {rows.map((row, rowIndex) => (
          <div key={rowIndex} className="row-editor">
            <Suggest
              className="input"
              inputRef={rowIndex === 0 ? firstInput : undefined}
              placeholder={labels.description}
              aria-label={`${labels.description} for item ${rowIndex + 1}`}
              value={row.description}
              onChange={(value) => setCell(rowIndex, 'description', value)}
              options={options}
              onPick={({ item }) => setRows(rows.map((current, i) => (i === rowIndex ? withSavedItem(element, current, item) : current)))}
            />
            <div className="row-editor__numbers">
              {columns.qty && (
                <input className="input" inputMode="decimal" placeholder={labels.qty} aria-label={labels.qty} value={row.qty ?? ''} onChange={(event) => setCell(rowIndex, 'qty', event.target.value)} />
              )}
              {columns.rate ? (
                <input className="input" inputMode="decimal" placeholder={labels.rate} aria-label={labels.rate} value={row.rate ?? ''} onChange={(event) => setCell(rowIndex, 'rate', event.target.value)} />
              ) : (
                <input className="input" inputMode="decimal" placeholder={labels.amount} aria-label={labels.amount} value={row.amount ?? ''} onChange={(event) => setCell(rowIndex, 'amount', event.target.value)} />
              )}
              {columns.rate && <span className="row-editor__amount">{formatAmount(typedAmount(element, row)) || '—'}</span>}
              <button type="button" className="icon-button" aria-label={`Remove item ${rowIndex + 1}`} onClick={() => setRows(rows.filter((_, i) => i !== rowIndex))}>
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
        <button type="button" className="btn btn--secondary btn--block" onClick={() => setRows([...rows, EMPTY_ROW])}>
          <Plus size={16} /> Add item
        </button>
      </div>
    );
  }

  return (
    <div ref={panel} className="fill-panel" role="dialog" aria-label={title} onKeyDown={(event) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        onActive(null);
      }
    }}>
      <div className="fill-panel__head">
        <span className="fill-panel__step">
          {index + 1} of {spots.length}
        </span>
        <strong className="fill-panel__title">{title}</strong>
        <button type="button" className="icon-button" aria-label="Close" onClick={() => onActive(null)}>
          <X size={18} />
        </button>
      </div>
      <div className="fill-panel__body">{body}</div>
      <div className="fill-panel__foot">
        <button type="button" className="btn btn--secondary" disabled={index === 0} aria-label="Back" onClick={() => onActive(spots[index - 1].id)}>
          <ChevronLeft size={18} />
        </button>
        <button type="button" className="btn btn--primary btn--grow" onClick={next}>
          {last ? 'Done' : 'Next'}
        </button>
      </div>
    </div>
  );
}
