import { formatDay, formatMonth, formatMoney, formatNumber } from '../../utils/format';

// Everything on the page is sized in points, so the page is the same on every screen and prints at size.
export const pt = (value) => `${value}pt`;

export const fontStack = (family) => `'${family}', Inter, system-ui, sans-serif`;

export const textStyle = (element) => ({
  fontFamily: fontStack(element.fontFamily),
  fontSize: pt(element.fontSize),
  fontWeight: element.bold ? 700 : 400,
  fontStyle: element.italic ? 'italic' : 'normal',
  textDecoration: element.underline ? 'underline' : 'none',
  color: element.color,
  textAlign: element.align,
  lineHeight: element.lineHeight,
  letterSpacing: pt(element.letterSpacing),
});

// 1,250.50 — amounts inside the items table, where the currency is understood.
const plain = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatAmount = (value) => (value === null || value === undefined || value === '' ? '' : plain.format(value));

// A blank's value as printed; empty prints nothing.
export const blankDisplay = (element, value, currency) => {
  if (value === null || value === undefined || value === '') return '';
  switch (element.kind) {
    case 'amount':
      return formatMoney(value, currency);
    case 'calc':
      return element.format === 'number' ? formatNumber(value) : formatMoney(value, currency);
    case 'number':
      return formatNumber(value);
    case 'date':
      return formatDay(value);
    case 'month':
      return formatMonth(value);
    default:
      return String(value);
  }
};
