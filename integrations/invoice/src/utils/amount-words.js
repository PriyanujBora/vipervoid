// An amount written out for receipts: 12250.5 → "Rupees Twelve Thousand Two Hundred Fifty and Fifty Paise Only".
// Rupees use the Indian system (lakh, crore); other currencies use thousand, million, billion.

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const CURRENCY_WORDS = {
  INR: ['Rupees', 'Paise'],
  USD: ['Dollars', 'Cents'],
  EUR: ['Euros', 'Cents'],
  GBP: ['Pounds', 'Pence'],
  AED: ['Dirhams', 'Fils'],
};

const belowHundred = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`);

const belowThousand = (n) =>
  [n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred` : '', n % 100 ? belowHundred(n % 100) : ''].filter(Boolean).join(' ');

const indianWords = (n) => {
  const parts = [];
  if (n >= 1e7) parts.push(`${indianWords(Math.floor(n / 1e7))} Crore`);
  if (Math.floor(n / 1e5) % 100) parts.push(`${belowHundred(Math.floor(n / 1e5) % 100)} Lakh`);
  if (Math.floor(n / 1e3) % 100) parts.push(`${belowHundred(Math.floor(n / 1e3) % 100)} Thousand`);
  if (n % 1000) parts.push(belowThousand(n % 1000));
  return parts.join(' ');
};

const SCALES = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];

const internationalWords = (n) => {
  const parts = [];
  for (let scale = 0; n > 0; scale += 1, n = Math.floor(n / 1000)) {
    if (n % 1000) parts.unshift(`${belowThousand(n % 1000)}${SCALES[scale] ? ` ${SCALES[scale]}` : ''}`);
  }
  return parts.join(' ');
};

export const amountInWords = (value, currency = 'INR') => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '';
  const cents = Math.round(Math.abs(value) * 100);
  const whole = Math.floor(cents / 100);
  const fraction = cents % 100;
  const words = currency === 'INR' ? indianWords : internationalWords;
  const [major, minor] = CURRENCY_WORDS[currency] ?? [currency, 'Cents'];

  let text = `${major} ${whole === 0 ? 'Zero' : words(whole)}`;
  if (fraction) text += ` and ${words(fraction)} ${minor}`;
  return `${value < 0 ? 'Minus ' : ''}${text} Only`;
};
