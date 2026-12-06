// Money, dates and numbers, formatted the same way as the web app. The web version leans on
// Intl; this port keeps tiny manual fallbacks for Hermes builds where Intl is unavailable.

const number = new Intl.NumberFormat('en-IN');
const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const dateOnly = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' });
const monthYear = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });
const moneyFormats = new Map();

const fallbackGroup = (value) => {
  const [whole, fraction] = String(value).split('.');
  const sign = whole.startsWith('-') ? '-' : '';
  const digits = whole.replace('-', '');
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
  return `${sign}${grouped}${fraction ? `.${fraction}` : ''}`;
};

const moneyFormat = (currency) => {
  if (!moneyFormats.has(currency)) {
    let format;
    try {
      format = new Intl.NumberFormat('en-IN', { style: 'currency', currency });
    } catch {
      format = null;
    }
    moneyFormats.set(currency, format);
  }
  return moneyFormats.get(currency);
};

const isBlank = (value) => value === null || value === undefined || value === '';

// ₹1,560.00. Unknown amounts show as a dash.
export const formatMoney = (value, currency = 'INR') => {
  if (isBlank(value)) return '—';
  const format = moneyFormat(currency);
  if (format) {
    try {
      return format.format(value);
    } catch {
      // Fall through to the manual form.
    }
  }
  const symbol = currencySymbol(currency);
  return `${value < 0 ? '−' : ''}${symbol}${fallbackGroup(Math.abs(Number(value)).toFixed(2))}`;
};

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
export const currencySymbol = (currency = 'INR') => {
  const format = moneyFormat(currency);
  try {
    return format?.formatToParts(0).find((part) => part.type === 'currency')?.value ?? currency;
  } catch {
    const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'د.إ' };
    return symbols[currency] ?? currency;
  }
};

export const formatNumber = (value) => {
  if (isBlank(value)) return '—';
  try {
    return number.format(value);
  } catch {
    return fallbackGroup(String(value));
  }
};

// 1,250.50 — amounts inside the items table, where the currency is understood.
const plain = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatAmount = (value) => {
  if (isBlank(value)) return '';
  try {
    return plain.format(value);
  } catch {
    return Number(value).toFixed(2);
  }
};

// Local time, e.g. "11 Oct 2026, 3:05 pm"
export const formatDateTime = (iso) => {
  if (!iso) return '—';
  try {
    return dateTime.format(new Date(iso));
  } catch {
    return String(iso);
  }
};

export const formatDate = (iso) => {
  if (!iso) return '—';
  try {
    return dateOnly.format(new Date(iso));
  } catch {
    return String(iso);
  }
};

// Calendar days ('2026-10-20') and months ('2026-10') carry no time zone, so they are read as local dates.
const parseDay = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const formatDay = (day) => {
  if (!day) return '—';
  try {
    return dateOnly.format(parseDay(day));
  } catch {
    return String(day);
  }
};

export const formatMonth = (month) => {
  if (!month) return '—';
  try {
    return monthYear.format(parseDay(`${month}-01`));
  } catch {
    return String(month);
  }
};

const pad = (n) => String(n).padStart(2, '0');

// Today on this device, as '2026-10-20'.
export const todayDay = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const thisMonth = () => todayDay().slice(0, 7);

// The last day of a month: '2026-02' → '2026-02-28'.
export const monthEnd = (month) => {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(y, m, 0);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};
