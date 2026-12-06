import { useState } from 'react';
import Dropdown from '../ui/Dropdown';
import DateRangePicker from '../ui/DateRangePicker';
import Segmented from '../Segmented';
import Sheet from '../ui/Sheet';
import { formatMonth } from '../../utils/format';
import { shiftMonth, thisMonthKey } from '../../utils/period';
import { CURRENCIES } from '../../utils/design';

export const NO_FILTERS = { customerId: '', templateId: '', status: '', currency: '', minTotal: '', maxTotal: '' };

const PERIODS = [
  { value: 'month', label: 'A month' },
  { value: 'dates', label: 'Pick dates' },
  { value: 'last3', label: 'Last 3 months' },
  { value: 'year', label: 'This year' },
  { value: 'all', label: 'All time' },
];

const STATUSES = [
  { value: '', label: 'All' },
  { value: 'issued', label: 'Active' },
  { value: 'void', label: 'Cancelled' },
];

// The last two years of months, newest first.
const MONTH_OPTIONS = () => Array.from({ length: 24 }, (_, i) => shiftMonth(thisMonthKey(), -i)).map((month) => ({ value: month, label: formatMonth(month) }));

// In the sheet one day and a range are both "Pick dates" ({ from, to }); outside it they are 'day' / 'range'.
const toDraft = (period) => {
  if (period.kind === 'day') return { kind: 'dates', from: period.day, to: period.day };
  if (period.kind === 'range') return { kind: 'dates', from: period.from, to: period.to };
  return period;
};

const fromDraft = (draft) => {
  if (draft.kind !== 'dates') return draft;
  // Only a start picked: just that day.
  if (!draft.to || draft.to === draft.from) return { kind: 'day', day: draft.from };
  return { kind: 'range', from: draft.from, to: draft.to };
};

/**
 * Which bills to show: the period (a month, picked dates, …), a customer, a template, the amount
 * between two figures, and active or cancelled. Edits stay in the sheet until Show bills.
 */
export default function BillFilters({ open, onClose, period, filters, customers, templates, onApply }) {
  const [draftPeriod, setDraftPeriod] = useState(() => toDraft(period));
  const [draft, setDraft] = useState(filters);
  const currencies = [...new Set([...CURRENCIES, ...templates.map((template) => template.design?.settings?.currency), draft.currency].filter(Boolean))];
  const [error, setError] = useState(null);

  // Start from what is shown each time the sheet opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraftPeriod(toDraft(period));
      setDraft(filters);
      setError(null);
    }
  }

  const set = (key) => (value) => setDraft((current) => ({ ...current, [key]: value }));

  const pickKind = (kind) => {
    setError(null);
    if (kind === 'month') setDraftPeriod({ kind, month: draftPeriod.month ?? thisMonthKey() });
    else if (kind === 'dates') setDraftPeriod({ kind, from: draftPeriod.from ?? null, to: draftPeriod.to ?? null });
    else setDraftPeriod({ kind });
  };

  const apply = () => {
    if (draftPeriod.kind === 'dates' && !draftPeriod.from) return setError('Pick a day on the calendar.');
    if ([draft.minTotal, draft.maxTotal].some((value) => value !== '' && (!Number.isFinite(Number(value)) || Number(value) < 0))) {
      return setError('Enter an amount of zero or more.');
    }
    if (draft.minTotal !== '' && draft.maxTotal !== '' && Number(draft.minTotal) > Number(draft.maxTotal)) {
      return setError('The lowest amount must not be more than the highest.');
    }
    onApply(fromDraft(draftPeriod), draft);
    return onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filter bills"
      size={draftPeriod.kind === 'dates' ? 'wide' : 'medium'}
      footer={
        <>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              setDraftPeriod({ kind: 'month', month: thisMonthKey() });
              setDraft(NO_FILTERS);
              setError(null);
            }}
          >
            Reset
          </button>
          <button type="button" className="btn btn--primary" onClick={apply}>
            Show bills
          </button>
        </>
      }
    >
      <div className="filters">
        <div className="field filters__when">
          <span className="field__label">When</span>
          <div className="chips filters__periods">
            {PERIODS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`chip${draftPeriod.kind === option.value ? ' is-on' : ''}`}
                aria-pressed={draftPeriod.kind === option.value}
                onClick={() => pickKind(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          {draftPeriod.kind === 'month' && (
            <Dropdown label="Month" value={draftPeriod.month} options={MONTH_OPTIONS()} onChange={(month) => setDraftPeriod({ kind: 'month', month })} />
          )}
        </div>

        {/* Picking dates puts the calendar beside the other filters (stacked on a phone). */}
        <div className={draftPeriod.kind === 'dates' ? 'filters__split' : 'filters__stack'}>
          {draftPeriod.kind === 'dates' && (
            <DateRangePicker
              value={{ from: draftPeriod.from, to: draftPeriod.to }}
              onChange={({ from, to }) => {
                setError(null);
                setDraftPeriod({ kind: 'dates', from, to });
              }}
            />
          )}

          <div className="filters__rest">
            <div className="field">
              <span className="field__label">Customer</span>
              <Dropdown
                label="Customer"
                value={draft.customerId}
                options={[{ value: '', label: 'Everyone' }, ...customers.map((customer) => ({ value: String(customer.id), label: customer.name, detail: customer.phone }))]}
                onChange={set('customerId')}
              />
            </div>

            <div className="field">
              <span className="field__label">Currency</span>
              <Dropdown
                label="Currency"
                value={draft.currency}
                options={[{ value: '', label: 'All currencies' }, ...currencies.map((currency) => ({ value: currency, label: currency }))]}
                onChange={(currency) => setDraft((current) => ({ ...current, currency, minTotal: '', maxTotal: '' }))}
              />
            </div>
            <div className="field">
              <span className="field__label">{draft.currency ? `Amount (${draft.currency})` : 'Amount'}</span>
              <div className="form__row">
                <input className="input" inputMode="decimal" type="number" min="0" placeholder="At least" aria-label="At least" disabled={!draft.currency} value={draft.minTotal} onChange={(event) => set('minTotal')(event.target.value)} />
                <input className="input" inputMode="decimal" type="number" min="0" placeholder="At most" aria-label="At most" disabled={!draft.currency} value={draft.maxTotal} onChange={(event) => set('maxTotal')(event.target.value)} />
              </div>
              {!draft.currency && <small className="muted">Choose a currency to filter by amount.</small>}
            </div>

            {templates.length > 1 && (
              <div className="field">
                <span className="field__label">Template</span>
                <Dropdown
                  label="Template"
                  value={draft.templateId}
                  options={[{ value: '', label: 'All templates' }, ...templates.map((template) => ({ value: String(template.id), label: template.name }))]}
                  onChange={set('templateId')}
                />
              </div>
            )}

            <div className="field">
              <span className="field__label">Bills</span>
              <Segmented options={STATUSES} value={draft.status} onChange={set('status')} label="Bills" />
            </div>

            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
