import { blankDesign, makeElement } from './design';

// Ready-made templates. The business's name, address, phone and logo are linked to Settings,
// so a new template already shows them. Everything can be changed in the template editor.

const ACCENT = '#4f46e5';
const SOFT = '#eef2ff';
const GREY = '#71717a';
const LINE = '#e4e4e7';

const text = (props) => makeElement('text', props);
const linked = (source, props) => makeElement('text', { source, text: '', ...props });
const blank = (props) => makeElement('blank', props);
const line = (props) => makeElement('line', { stroke: LINE, ...props });
const label = (props) => text({ fontSize: 8.5, bold: true, color: GREY, letterSpacing: 1, height: 12, ...props });

// The header every A4 starter shares: business on the left, logo on the right, a rule below.
const a4Header = (title) => [
  linked('business.name', { x: 48, y: 44, width: 380, height: 28, fontSize: 20, bold: true, autoFit: true }),
  linked('business.address', { x: 48, y: 76, width: 300, height: 26, fontSize: 9.5, color: GREY }),
  linked('business.phone', { x: 48, y: 104, width: 200, height: 13, fontSize: 9.5, color: GREY, text: 'Phone: ' }),
  linked('business.taxId', { x: 250, y: 104, width: 180, height: 13, fontSize: 9.5, color: GREY, text: 'GSTIN: ' }),
  makeElement('image', { x: 475, y: 40, width: 72, height: 72, source: 'business.logo' }),
  line({ x: 48, y: 132, width: 499 }),
  text({ x: 48, y: 152, width: 250, height: 18, text: title, fontSize: 13, bold: true, color: ACCENT, letterSpacing: 2 }),
  label({ x: 330, y: 150, width: 90, text: 'BILL NO.', align: 'right' }),
  blank({ x: 427, y: 148, width: 120, height: 15, role: 'billNumber', label: 'Bill no.', fontSize: 10.5, bold: true, align: 'right' }),
  label({ x: 330, y: 168, width: 90, text: 'DATE', align: 'right' }),
  blank({ x: 427, y: 166, width: 120, height: 15, kind: 'date', role: 'billDate', label: 'Date', fontSize: 10.5, align: 'right' }),
];

const a4Footer = () => [
  makeElement('image', { x: 400, y: 672, width: 147, height: 50, source: 'business.signature' }),
  line({ x: 400, y: 726, width: 147, stroke: '#a1a1aa' }),
  text({ x: 400, y: 732, width: 147, height: 13, text: 'Signature', fontSize: 9, color: GREY, align: 'center' }),
  text({ x: 48, y: 794, width: 499, height: 13, text: 'Thank you!', fontSize: 9, color: GREY, align: 'center' }),
];

const totalsBlock = (props) =>
  makeElement('totals', {
    x: 327,
    width: 220,
    height: 60,
    fontSize: 10.5,
    totalFill: SOFT,
    totalColor: '#3730a3',
    ...props,
  });

// The landlord's monthly bill: rent, water and electricity, added up and written in words.
const rent = () => ({
  ...blankDesign({ width: 595, height: 842 }),
  elements: [
    ...a4Header('RENT INVOICE'),
    label({ x: 48, y: 204, width: 200, text: 'BILLED TO' }),
    blank({ x: 48, y: 220, width: 280, height: 20, role: 'customerName', label: 'Tenant name', fontSize: 14, bold: true, autoFit: true }),
    blank({ x: 48, y: 244, width: 280, height: 14, kind: 'phone', role: 'customerPhone', label: 'Tenant phone', fontSize: 10, color: '#52525b' }),
    blank({ x: 48, y: 262, width: 280, height: 28, kind: 'multiline', role: 'customerAddress', label: 'Flat / address', fontSize: 10, color: '#52525b' }),
    label({ x: 347, y: 204, width: 200, text: 'RENT FOR', align: 'right' }),
    blank({ x: 347, y: 220, width: 200, height: 20, kind: 'month', label: 'Month', fontSize: 14, bold: true, align: 'right' }),
    makeElement('items', {
      x: 48,
      y: 312,
      width: 499,
      height: 150,
      columns: { qty: false, rate: false },
      labels: { description: 'Description', qty: 'Qty', rate: 'Rate', amount: 'Amount' },
      defaultRows: [
        { description: 'Rent', qty: null, rate: null, amount: null },
        { description: 'Water charges', qty: null, rate: null, amount: null },
        { description: 'Electricity charges', qty: null, rate: null, amount: null },
      ],
    }),
    totalsBlock({ y: 474, subtotal: false }),
    makeElement('words', { x: 48, y: 520, width: 499, height: 14 }),
    label({ x: 48, y: 560, width: 200, text: 'NOTES' }),
    blank({ x: 48, y: 576, width: 320, height: 48, kind: 'multiline', label: 'Anything to add (optional)', fontSize: 10, color: '#52525b' }),
    ...a4Footer(),
  ],
});

// A general invoice for a shop or services: items with quantity and rate, discount, total in words.
const invoice = () => ({
  ...blankDesign({ width: 595, height: 842 }),
  elements: [
    ...a4Header('INVOICE'),
    label({ x: 48, y: 204, width: 200, text: 'BILLED TO' }),
    blank({ x: 48, y: 220, width: 300, height: 20, role: 'customerName', label: 'Customer name', fontSize: 14, bold: true, autoFit: true }),
    blank({ x: 48, y: 244, width: 300, height: 14, kind: 'phone', role: 'customerPhone', label: 'Phone', fontSize: 10, color: '#52525b' }),
    blank({ x: 48, y: 262, width: 300, height: 28, kind: 'multiline', role: 'customerAddress', label: 'Address', fontSize: 10, color: '#52525b' }),
    makeElement('items', { x: 48, y: 312, width: 499, height: 180, labels: { description: 'Item', qty: 'Qty', rate: 'Rate', amount: 'Amount' } }),
    totalsBlock({ y: 504, height: 80, discount: true }),
    makeElement('words', { x: 48, y: 596, width: 499, height: 14 }),
    label({ x: 48, y: 628, width: 200, text: 'NOTES' }),
    blank({ x: 48, y: 644, width: 320, height: 48, kind: 'multiline', label: 'Payment terms, bank details… (optional)', fontSize: 10, color: '#52525b' }),
    ...a4Footer(),
  ],
});

// A restaurant / café bill on an 80 mm thermal roll: menu items, GST split into CGST and SGST,
// rounded to the rupee. The roll grows as items are added.
const restaurant = () => {
  const center = { x: 10, width: 207, align: 'center' };
  const dashed = (y) => line({ x: 10, y, width: 207, dash: 'dashed', stroke: '#a1a1aa' });
  return {
    ...blankDesign({ width: 227, height: 384 }),
    elements: [
      linked('business.name', { ...center, y: 14, height: 18, fontSize: 13, bold: true, autoFit: true }),
      linked('business.address', { ...center, y: 34, height: 22, fontSize: 7.5, color: '#52525b' }),
      linked('business.phone', { ...center, y: 57, height: 10, fontSize: 7.5, color: '#52525b', text: 'Ph: ' }),
      linked('business.taxId', { ...center, y: 68, height: 10, fontSize: 7.5, color: '#52525b', text: 'GSTIN: ' }),
      dashed(84),
      text({ ...center, y: 90, height: 12, text: 'BILL', fontSize: 9, bold: true, letterSpacing: 2 }),
      blank({ x: 10, y: 106, width: 100, height: 11, role: 'billNumber', label: 'Bill no.', fontSize: 8, prefix: 'No: ' }),
      blank({ x: 117, y: 106, width: 100, height: 11, kind: 'date', role: 'billDate', label: 'Date', fontSize: 8, align: 'right' }),
      blank({ x: 10, y: 119, width: 207, height: 11, role: 'customerName', label: 'Customer / table (optional)', fontSize: 8 }),
      dashed(134),
      makeElement('items', {
        x: 8,
        y: 138,
        width: 211,
        height: 110,
        fontSize: 8,
        headerFill: null,
        lineColor: '#f4f4f5',
        labels: { description: 'Item', qty: 'Qty', rate: 'Rate', amount: 'Amt' },
      }),
      makeElement('totals', {
        x: 8,
        y: 252,
        width: 211,
        height: 80,
        fontSize: 8,
        taxes: [
          { label: 'CGST 2.5%', percent: 2.5 },
          { label: 'SGST 2.5%', percent: 2.5 },
        ],
        roundOff: true,
        labels: { subtotal: 'Subtotal', discount: 'Discount', roundOff: 'Round off', total: 'TOTAL' },
      }),
      dashed(342),
      text({ ...center, y: 350, height: 12, text: 'Thank you! Visit again', fontSize: 8, italic: true, color: '#52525b' }),
    ],
  };
};

// A "received with thanks" receipt, half a page in landscape.
const receipt = () => {
  const lineUnder = (x, y, width) => line({ x, y, width, dash: 'dotted', stroke: '#a1a1aa' });
  const sentence = (props) => text({ fontSize: 11.5, height: 16, color: '#3f3f46', ...props });
  const answer = (props) => blank({ fontSize: 12, height: 16, bold: true, autoFit: true, ...props });
  return {
    ...blankDesign({ width: 595, height: 420 }),
    elements: [
      makeElement('rect', { x: 16, y: 16, width: 563, height: 388, fill: null, stroke: LINE, strokeWidth: 1, radius: 10 }),
      linked('business.name', { x: 40, y: 36, width: 515, height: 24, fontSize: 18, bold: true, align: 'center', autoFit: true }),
      linked('business.address', { x: 40, y: 62, width: 515, height: 13, fontSize: 9, color: GREY, align: 'center' }),
      linked('business.phone', { x: 40, y: 76, width: 515, height: 13, fontSize: 9, color: GREY, align: 'center', text: 'Phone: ' }),
      text({ x: 40, y: 104, width: 515, height: 16, text: 'PAYMENT RECEIPT', fontSize: 11, bold: true, color: ACCENT, letterSpacing: 3, align: 'center' }),
      blank({ x: 40, y: 134, width: 220, height: 14, role: 'billNumber', label: 'Receipt no.', fontSize: 10, prefix: 'Receipt no. ' }),
      blank({ x: 335, y: 134, width: 220, height: 14, kind: 'date', role: 'billDate', label: 'Date', fontSize: 10, prefix: 'Date: ', align: 'right' }),

      sentence({ x: 40, y: 176, width: 170, text: 'Received with thanks from' }),
      answer({ x: 210, y: 175, width: 345, role: 'customerName', label: 'Name' }),
      lineUnder(210, 193, 345),
      sentence({ x: 40, y: 212, width: 70, text: 'the sum of' }),
      makeElement('words', { x: 110, y: 211, width: 445, height: 16, fontSize: 11.5, italic: true, bold: false, color: '#18181b', prefix: '', autoFit: true }),
      lineUnder(110, 229, 445),
      sentence({ x: 40, y: 248, width: 60, text: 'towards' }),
      answer({ x: 100, y: 247, width: 455, label: 'e.g. Rent for October' }),
      lineUnder(100, 265, 455),
      sentence({ x: 40, y: 284, width: 60, text: 'paid by' }),
      answer({ x: 100, y: 283, width: 200, label: 'Cash / UPI / Cheque', defaultValue: 'Cash' }),
      lineUnder(100, 301, 200),

      makeElement('rect', { x: 40, y: 330, width: 190, height: 44, fill: SOFT, stroke: null, radius: 8 }),
      blank({ x: 52, y: 342, width: 166, height: 22, kind: 'amount', label: 'Amount', fontSize: 16, bold: true, align: 'center', color: '#3730a3', autoFit: true }),
      makeElement('image', { x: 395, y: 300, width: 150, height: 48, source: 'business.signature' }),
      line({ x: 385, y: 352, width: 170, stroke: '#a1a1aa' }),
      text({ x: 385, y: 358, width: 170, height: 13, text: 'Signature', fontSize: 9, color: GREY, align: 'center' }),
    ],
  };
};

export const STARTERS = [
  { id: 'rent', name: 'Rent invoice', hint: 'Rent, water and electricity, added up', prefix: 'RENT-', design: rent },
  { id: 'restaurant', name: 'Restaurant bill', hint: 'Menu items with GST, on a receipt roll', prefix: 'BILL-', design: restaurant },
  { id: 'invoice', name: 'Invoice', hint: 'Items, quantity and rate, for a shop or services', prefix: 'INV-', design: invoice },
  { id: 'receipt', name: 'Payment receipt', hint: '“Received with thanks” for money received', prefix: 'RCPT-', design: receipt },
  { id: 'blank', name: 'Blank page', hint: 'Start from nothing', prefix: 'INV-', design: () => blankDesign({ width: 595, height: 842 }) },
];

// What kind of business → the template to start with.
export const BUSINESS_KINDS = [
  { id: 'rent', label: 'Rent / property', starter: 'rent' },
  { id: 'restaurant', label: 'Restaurant / café', starter: 'restaurant' },
  { id: 'shop', label: 'Shop / services', starter: 'invoice' },
  { id: 'other', label: 'Something else', starter: 'invoice' },
];
