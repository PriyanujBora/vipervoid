import { roundTo, toNumber } from './bill';

export const EMPTY_ROW = { description: '', qty: '', rate: '', amount: '' };

// A row's amount while it is being typed: worked out from qty and rate (using element.operation,
// which defaults to multiply; no qty means 1 for × and ÷, 0 for + and −) where the table has a rate
// column, else the amount typed. null while it can't be worked out yet.
export const typedAmount = (element, row) => {
  if (!element.columns.rate) {
    const amount = toNumber(row.amount);
    return Number.isFinite(amount) ? amount : null;
  }
  const rate = toNumber(row.rate);
  if (!Number.isFinite(rate)) return null;
  if (!element.columns.qty) return roundTo(rate);
  const operation = element.operation ?? 'multiply';
  const defaultQty = operation === 'add' || operation === 'subtract' ? 0 : 1;
  const qty = toNumber(row.qty) ?? defaultQty;
  if (!Number.isFinite(qty)) return null;
  switch (operation) {
    case 'add':
      return roundTo(qty + rate);
    case 'subtract':
      return roundTo(qty - rate);
    case 'divide':
      return rate === 0 ? null : roundTo(qty / rate);
    default:
      return roundTo(qty * rate);
  }
};

// A saved item put into a row: its name, and its last rate (or amount, in a table without rates).
export const withSavedItem = (element, row, item) => ({
  ...row,
  description: item.description,
  ...(item.rate === null ? {} : element.columns.rate ? { rate: item.rate } : { amount: item.rate }),
});

// Saved bill values back into what the form holds (numbers shown as typed text, nulls as empty).
export const rowsForEditing = (rows) =>
  (rows ?? []).map((row) => ({
    description: row.description ?? '',
    qty: row.qty ?? '',
    rate: row.rate ?? '',
    amount: row.amount ?? '',
  }));
