const number = new Intl.NumberFormat('en-IN');
const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const dateOnly = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' });
const monthYear = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });
const moneyFormats = new Map();

const moneyFormat = (currency) => {
  if (!moneyFormats.has(currency)) {
    let format;
    try {
      format = new Intl.NumberFormat('en-IN', { style: 'currency', currency });
    } catch {
      format = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    moneyFormats.set(currency, format);
  }
  return moneyFormats.get(currency);
};

const isBlank = (value) => value === null || value === undefined || value === '';

// ₹1,560.00. Unknown amounts show as a dash.
export const formatMoney = (value, currency = 'INR') => (isBlank(value) ? '—' : moneyFormat(currency).format(value));

// Short amounts for the overview cards, in the Indian way: ₹950, ₹17.03K, ₹14.34L, ₹34.56Cr.
const SHORT_UNITS = [
  [1e7, 'Cr'],
  [1e5, 'L'],
  [1e3, 'K'],
];
const twoDecimals = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export const formatShortMoney = (value, currency = 'INR') => {
  if (isBlank(value)) return '—';
  const symbol = currencySymbol(currency);
  const [size, unit] = SHORT_UNITS.find(([threshold]) => Math.abs(value) >= threshold) ?? [1, ''];
  // Cut, not round, so ₹99,999 doesn't show as ₹100K.
  const shown = Math.trunc((value / size) * 100) / 100;
  return `${value < 0 ? '−' : ''}${symbol}${twoDecimals.format(Math.abs(shown))}${unit}`;
};

// "₹" for INR, "$" for USD, … for the money inputs on the invoice form.
export const currencySymbol = (currency = 'INR') =>
  moneyFormat(currency)
    .formatToParts(0)
    .find((part) => part.type === 'currency')?.value ?? currency;

export const formatNumber = (value) => (isBlank(value) ? '—' : number.format(value));

// Local time, e.g. "11 Oct 2026, 3:05 pm"
export const formatDateTime = (iso) => (iso ? dateTime.format(new Date(iso)) : '—');

export const formatDate = (iso) => (iso ? dateOnly.format(new Date(iso)) : '—');

// Calendar days ('2026-10-20') and months ('2026-10') carry no time zone, so they are read as local dates.
const parseDay = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const formatDay = (day) => (day ? dateOnly.format(parseDay(day)) : '—');

export const formatMonth = (month) => (month ? monthYear.format(parseDay(`${month}-01`)) : '—');

const pad = (n) => String(n).padStart(2, '0');

// Today on this device, as '2026-10-20'.
export const todayDay = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const thisMonth = () => todayDay().slice(0, 7);
