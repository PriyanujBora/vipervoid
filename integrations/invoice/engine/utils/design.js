import { thisMonth, todayDay } from './format.js';

// A template's design, as stored by the backend (see "Template design" in the backend README):
//   { page: { width, height, background }, settings: { currency }, elements: [...] }
// Coordinates are points (1/72 inch), so an A4 page is 595 × 842 on every screen.

// CSS pixels per point: the page is drawn in pt, and 1pt = 4/3 px (the web app uses this when
// measuring a rendered page; the native PaperPreview scales straight from points).
export const PX_PER_PT = 4 / 3;

export const PAGE_PRESETS = [
  { id: 'a4', label: 'A4', width: 595, height: 842 },
  { id: 'a5', label: 'A5', width: 420, height: 595 },
  { id: 'letter', label: 'Letter', width: 612, height: 792 },
  { id: 'receipt80', label: 'Receipt 80 mm', width: 227, height: 400, receipt: true },
  { id: 'receipt58', label: 'Receipt 58 mm', width: 164, height: 360, receipt: true },
];

export const pagePreset = ({ width, height }) =>
  PAGE_PRESETS.find((preset) => (preset.width === width && preset.height === height) || (!preset.receipt && preset.width === height && preset.height === width)) ??
  PAGE_PRESETS.find((preset) => preset.receipt && preset.width === width);

export const FONTS = ['Inter', 'Poppins', 'Playfair Display', 'Arial', 'Georgia', 'Times New Roman', 'Courier New'];

export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED'];

export const COLORS = ['#18181b', '#52525b', '#a1a1aa', '#ffffff', '#4f46e5', '#2563eb', '#0d9488', '#16a34a', '#ca8a04', '#dc2626', '#db2777', '#eef2ff'];

// "What goes here?" for a blank: its kind and, for the automatic ones, its role.
export const BLANK_OPTIONS = [
  { value: 'text', label: 'Short text (any words)', kind: 'text', role: null },
  { value: 'multiline', label: 'Paragraph / notes (several lines)', kind: 'multiline', role: null },
  { value: 'amount', label: 'Money amount (₹)', kind: 'amount', role: null },
  { value: 'number', label: 'Number or quantity (units, hours…)', kind: 'number', role: null },
  { value: 'calc', label: 'Auto-calculated total (×, +, −, ÷)', kind: 'calc', role: null },
  { value: 'date', label: 'Calendar date', kind: 'date', role: null },
  { value: 'month', label: 'Billing month (e.g. Nov 2026)', kind: 'month', role: null },
  { value: 'phone', label: 'Phone number', kind: 'phone', role: null },
  { value: 'customerName', label: 'Customer’s name (auto-saved)', kind: 'text', role: 'customerName' },
  { value: 'customerPhone', label: 'Customer’s phone (for WhatsApp)', kind: 'phone', role: 'customerPhone' },
  { value: 'customerAddress', label: 'Customer’s address', kind: 'multiline', role: 'customerAddress' },
  { value: 'billNumber', label: 'Bill number (automatic)', kind: 'text', role: 'billNumber' },
  { value: 'billDate', label: 'Bill date (today, can be changed)', kind: 'date', role: 'billDate' },
];

export const blankOption = (element) => BLANK_OPTIONS.find((option) => (element.role ? option.role === element.role : option.value === element.kind && !option.role));

// Text that shows the business details from Settings.
export const BUSINESS_FIELDS = {
  'business.name': { label: 'Business name', field: 'name' },
  'business.address': { label: 'Address', field: 'address' },
  'business.phone': { label: 'Phone', field: 'phone' },
  'business.email': { label: 'Email', field: 'email' },
  'business.taxId': { label: 'GSTIN / tax number', field: 'taxId' },
};

export const ELEMENT_NAMES = {
  text: 'Fixed Text',
  blank: 'Fill-in Box',
  items: 'Items & Charges Table',
  totals: 'Subtotal, Tax & Total',
  words: 'Amount in Words',
  rect: 'Background Box / Border',
  line: 'Divider Line',
  image: 'Picture / Stamp',
};

// Plain-English name and one-line explanation for the edit drawer header.
export const describeElement = (element) => {
  if (!element) return { title: 'Page & Bill Numbers', subtitle: 'Paper size, currency, and automatic bill numbering.' };
  switch (element.type) {
    case 'text':
      if (element.source) {
        const field = BUSINESS_FIELDS[element.source];
        return {
          title: `Your ${field?.label ?? 'business detail'}`,
          subtitle: 'Filled in automatically from your Settings.',
        };
      }
      return element.fontSize >= 16
        ? { title: 'Big Title / Heading', subtitle: 'Fixed heading printed on every bill.' }
        : { title: 'Fixed Text / Note', subtitle: 'Words that stay the same on every bill.' };
    case 'blank':
      if (element.role === 'customerName') return { title: 'Customer Name Box', subtitle: 'Type a name on each bill, or pick a saved customer.' };
      if (element.role === 'customerPhone') return { title: 'Customer Phone Box', subtitle: 'Used to send the finished bill on WhatsApp.' };
      if (element.role === 'customerAddress') return { title: 'Customer Address Box', subtitle: 'Remembered automatically for each customer.' };
      if (element.role === 'billNumber') return { title: 'Automatic Bill Number', subtitle: 'Numbers every saved bill in order automatically.' };
      if (element.role === 'billDate') return { title: 'Bill Date Box', subtitle: 'Starts with today’s date when you make a bill.' };
      if (element.kind === 'calc') return { title: 'Auto-Calculated Box', subtitle: 'Calculates the answer automatically from other boxes.' };
      if (element.kind === 'amount') return { title: 'Money Amount Box', subtitle: 'Type a price or money amount here on each bill.' };
      if (element.kind === 'number') return { title: 'Number / Units Box', subtitle: 'Type quantity, units, hours, or any number on each bill.' };
      if (element.kind === 'month') return { title: 'Billing Month Box', subtitle: 'Pick the billing month from a list on each bill.' };
      if (element.kind === 'date') return { title: 'Date Box', subtitle: 'Pick a calendar date on each bill.' };
      if (element.kind === 'phone') return { title: 'Phone Number Box', subtitle: 'Type a phone number on each bill.' };
      if (element.kind === 'multiline') return { title: 'Notes / Paragraph Box', subtitle: 'Several lines you can fill in on each bill.' };
      return { title: 'Short Fill-in Box', subtitle: 'An empty box you fill in when making each bill.' };
    case 'items':
      return { title: 'Items & Charges Table', subtitle: 'Lists what you are charging for and adds up each row.' };
    case 'totals':
      return { title: 'Subtotal, Tax & Total', subtitle: 'Adds up the items table, GST/taxes, discount, and final total.' };
    case 'words':
      return { title: 'Amount in Words', subtitle: 'Writes out the bill’s final total in words automatically.' };
    case 'rect':
      return { title: 'Background Box / Border', subtitle: 'A shaded box or border frame on the page.' };
    case 'line':
      return { title: 'Divider Line', subtitle: 'A straight line to separate parts of your bill.' };
    case 'image':
      if (element.source === 'business.logo') return { title: 'Your Business Logo', subtitle: 'Shows your logo from Settings.' };
      if (element.source === 'business.signature') return { title: 'Your Signature', subtitle: 'Places your saved signature on every bill.' };
      return { title: 'Picture / Stamp', subtitle: 'An image, QR code, or stamp printed on the bill.' };
    default:
      return { title: ELEMENT_NAMES[element.type] ?? 'Item', subtitle: '' };
  }
};

// Ids double as DOM keys, so they stay letters and digits.
export const newId = (prefix = 'e') => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const clone = (value) => {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
};

const TEXT_DEFAULTS = {
  fontFamily: 'Inter',
  fontSize: 12,
  bold: false,
  italic: false,
  underline: false,
  color: '#18181b',
  align: 'left',
  lineHeight: 1.3,
  letterSpacing: 0,
  autoFit: false,
};

const TYPE_DEFAULTS = {
  text: { ...TEXT_DEFAULTS, width: 220, height: 18, text: 'Text', source: null },
  blank: { ...TEXT_DEFAULTS, width: 200, height: 18, label: 'Write here', kind: 'text', role: null, defaultValue: '', prefix: '', calc: null, format: 'amount' },
  items: {
    width: 499,
    height: 150,
    fontFamily: 'Inter',
    fontSize: 11,
    color: '#18181b',
    headerFill: '#f4f4f5',
    headerColor: '#18181b',
    lineColor: '#e4e4e7',
    columns: { qty: true, rate: true },
    operation: 'multiply',
    labels: { description: 'Item', qty: 'Qty', rate: 'Rate', amount: 'Amount' },
    defaultRows: [],
  },
  totals: {
    width: 220,
    height: 60,
    fontFamily: 'Inter',
    fontSize: 11,
    color: '#18181b',
    subtotal: true,
    taxes: [],
    discount: false,
    roundOff: false,
    labels: { subtotal: 'Subtotal', discount: 'Discount', roundOff: 'Round off', total: 'Total' },
    totalFill: null,
    totalColor: '#18181b',
  },
  words: { ...TEXT_DEFAULTS, width: 400, height: 16, fontSize: 10, italic: true, color: '#52525b', prefix: 'In words: ' },
  rect: { width: 160, height: 80, fill: '#f4f4f5', stroke: null, strokeWidth: 1, radius: 8 },
  line: { width: 200, height: 1, stroke: '#d4d4d8', strokeWidth: 1, dash: 'solid', vertical: false },
  image: { width: 72, height: 72, src: null, source: null },
};

export const makeElement = (type, props = {}) => ({
  id: newId(),
  type,
  x: 40,
  y: 40,
  opacity: 1,
  locked: false,
  ...clone(TYPE_DEFAULTS[type]),
  ...props,
});

export const blankDesign = ({ width, height }) => ({
  page: { width, height, background: '#ffffff' },
  settings: { currency: 'INR' },
  elements: [],
});

// The box an element occupies on the page. A line is as thick as its stroke.
export const frameBox = (element) => {
  if (element.type !== 'line') return { x: element.x, y: element.y, width: element.width, height: element.height };
  const thickness = Math.max(element.strokeWidth, 1);
  return element.vertical
    ? { x: element.x, y: element.y, width: thickness, height: element.height }
    : { x: element.x, y: element.y, width: element.width, height: thickness };
};

const blankStart = (element) => {
  if (element.defaultValue) return element.defaultValue;
  if (element.kind === 'date') return todayDay();
  if (element.kind === 'month') return thisMonth();
  return '';
};

// What a new bill starts with: each blank's starting value, the table's starting rows, no discount.
export const initialBillValues = (design) => {
  const values = {};
  for (const element of design.elements) {
    // A calculated spot is worked out from the others, so it has nothing to start with.
    if (element.type === 'blank' && element.role !== 'billNumber' && element.kind !== 'calc') values[element.id] = blankStart(element);
    if (element.type === 'items') {
      values[element.id] = (element.defaultRows ?? []).map((row) => ({
        description: row.description,
        qty: row.qty ?? '',
        rate: row.rate ?? '',
        amount: row.amount ?? '',
      }));
    }
    if (element.type === 'totals' && element.discount) values[element.id] = { discount: '' };
  }
  return values;
};

// The places a person fills in, top to bottom then left to right: blanks, the items, the discount.
// A calculated spot is read-only, so it is not one of them.
export const fillSpots = (design) => {
  const totals = design.elements.find((element) => element.type === 'totals');
  return design.elements
    .filter((element) => (element.type === 'blank' && element.role !== 'billNumber' && element.kind !== 'calc') || element.type === 'items')
    .concat(totals?.discount ? [totals] : [])
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((element) => ({ id: element.id, type: element.type === 'totals' ? 'discount' : element.type }));
};

// "Electricity charges" → "electricity charges" for case-insensitive matching.
export const matches = (text, query) => text.toLowerCase().includes(query.trim().toLowerCase());
