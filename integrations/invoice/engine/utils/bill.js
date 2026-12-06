// Works out a bill from what was filled in on its template: checks every blank, normalises the item
// rows (amount = qty × rate), adds up the totals (taxes, discount, round off) and picks out the
// customer. This is a line-for-line port of invoice-maker-fn/src/utils/bill.js (which mirrors the
// backend's util/bill.js, the final say when a bill is saved).

export const MAX_AMOUNT = 9999999999.99;
const MAX_ROWS = 200;
const TEXT_LIMITS = { text: 500, multiline: 2000 };
const PHONE_PATTERN = /^\+?[0-9][0-9 ()-]{4,18}$/;
const PICTURE_PATTERN = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const MAX_PICTURE_LENGTH = 2000000;

// Blanks that fill themselves in, and which kinds each can be.
export const BLANK_ROLES = {
  customerName: ['text'],
  customerPhone: ['phone', 'text'],
  customerAddress: ['text', 'multiline'],
  billNumber: ['text'],
  billDate: ['date'],
};

// Keep the original calculation for already issued bills.
const legacyRoundTo = (value, digits = 2) => {
  const factor = 10 ** digits;
  return (Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * factor)) / factor;
};

// Shift the decimal before rounding so a half such as 10.075 remains exactly halfway.
export const roundTo = (value, digits = 2) => {
  const absolute = Math.abs(value);
  if (!Number.isFinite(absolute)) return value;
  const [coefficient, exponent = '0'] = String(absolute).split('e');
  const scaled = Number(`${coefficient}e${Number(exponent) + digits}`);
  return Math.sign(value) * Math.round(scaled) / (10 ** digits);
};

const isEmpty = (value) => value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

const isCalendarDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

// "12,500", "₹ 12500" and 12500 are all 12500. Returns null for empty, NaN for nonsense.
export const toNumber = (value) => {
  if (isEmpty(value)) return null;
  if (typeof value === 'number') return value;
  const cleaned = String(value).replace(/[,\s₹$€£]/g, '');
  return cleaned === '' ? null : Number(cleaned);
};

const amountOk = (value) => value === null || (Number.isFinite(value) && Math.abs(value) <= MAX_AMOUNT);

// Spots a calculation can use: numbers, amounts and other calculated amounts.
export const NUMERIC_KINDS = ['number', 'amount', 'calc'];
export const isNumericSpot = (element) => element.type === 'blank' && NUMERIC_KINDS.includes(element.kind);

// One blank's stored value, or { error } with a message for the person filling the bill.
const coerceBlank = (element, raw, round) => {
  const name = element.label || 'This blank';
  const text = String(raw).trim();
  switch (element.kind) {
    case 'number':
    case 'amount': {
      const value = toNumber(raw);
      if (!amountOk(value)) return { error: `${name} must be a number` };
      return { value: element.kind === 'amount' ? round(value) : value };
    }
    case 'date':
      return isCalendarDate(text) ? { value: text } : { error: `${name} must be a date` };
    case 'month':
      return /^\d{4}-(0[1-9]|1[0-2])$/.test(text) ? { value: text } : { error: `${name} must be a month` };
    case 'phone':
      return PHONE_PATTERN.test(text) ? { value: text } : { error: `${name} must be a phone number` };
    default: {
      const max = TEXT_LIMITS[element.kind] ?? 500;
      return text.length > max ? { error: `${name} is too long` } : { value: text };
    }
  }
};

// The item rows as stored: rows without numbers dropped, amounts worked out where the table has a rate column.
const computeRows = (element, input, errors, round) => {
  const rows = [];
  if (Array.isArray(input) && input.length > MAX_ROWS) {
    errors.push({ field: element.id, message: `Use at most ${MAX_ROWS} items on one bill.` });
  }
  const source = Array.isArray(input) ? input.slice(0, MAX_ROWS) : [];
  source.forEach((raw, index) => {
    const row = raw && typeof raw === 'object' ? raw : {};
    const where = `Item ${index + 1}`;
    const description = isEmpty(row.description) ? '' : String(row.description).trim();
    const qty = element.columns.qty ? toNumber(row.qty) : null;
    const rate = element.columns.rate ? toNumber(row.rate) : null;
    let amount = element.columns.rate ? null : toNumber(row.amount);

    if (description.length > 200) errors.push({ field: `${element.id}.${index}.description`, message: `${where}: the name is too long` });
    if (!amountOk(qty)) errors.push({ field: `${element.id}.${index}.qty`, message: `${where}: quantity must be a number` });
    if (!amountOk(rate)) errors.push({ field: `${element.id}.${index}.rate`, message: `${where}: rate must be a number` });
    if (!amountOk(amount)) errors.push({ field: `${element.id}.${index}.amount`, message: `${where}: amount must be a number` });
    if (!amountOk(qty) || !amountOk(rate) || !amountOk(amount)) return;

    // Worked out from qty and rate (defaulting to qty × rate; no quantity typed means 1 for ×/÷, 0 for +/−).
    if (element.columns.rate && rate !== null) {
      if (!element.columns.qty) {
        amount = round(rate);
      } else {
        const operation = element.operation ?? 'multiply';
        const left = qty ?? (operation === 'add' || operation === 'subtract' ? 0 : 1);
        if (operation === 'add') amount = round(left + rate);
        else if (operation === 'subtract') amount = round(left - rate);
        else if (operation === 'divide') {
          if (rate === 0) {
            errors.push({ field: `${element.id}.${index}.rate`, message: `${where}: can't divide by zero` });
            return;
          }
          amount = round(left / rate);
        } else {
          amount = round(left * rate);
        }
      }
      if (!amountOk(amount)) {
        errors.push({ field: `${element.id}.${index}.amount`, message: `${where}: amount is too large` });
        return;
      }
    } else if (amount !== null) amount = round(amount);

    // A row with nothing to charge (left empty, or only a name like an unused "Water charges") isn't billed.
    if (qty === null && rate === null && amount === null) return;
    rows.push({ description, qty, rate, amount });
  });
  return rows;
};

const computeTotals = (element, subtotal, input, errors, round, roundWhole) => {
  const taxes = (element.taxes ?? []).map((tax) => ({ ...tax, amount: round((subtotal * tax.percent) / 100) }));
  let discount = 0;
  if (element.discount) {
    const typed = toNumber(input && typeof input === 'object' ? input.discount : null);
    if (!amountOk(typed)) errors.push({ field: `${element.id}.discount`, message: 'Discount must be a number' });
    else discount = round(typed ?? 0);
  }
  const exact = round(subtotal + taxes.reduce((sum, tax) => sum + tax.amount, 0) - discount);
  const total = element.roundOff ? roundWhole(exact) : exact;
  return { subtotal, taxes, discount, roundOff: round(total - exact), total };
};

/**
 * @param design   the template design ({ elements, ... })
 * @param input    what was filled in: { [blankId]: value, [itemsId]: [rows], [totalsId]: { discount } }
 * @param context  { numberLabel, issueDate } — the bill's number and the default date ('YYYY-MM-DD')
 * @returns {{
 *   values: object,        what is stored and printed, keyed like `input`; a signature spot holds a
 *                          picture for this bill only, 'none' to leave it off, or nothing for the saved one
 *   total: number | null,  the bill's total: the totals block, else the items, else the amount blanks
 *   issueDate: string,     the date blank's value, else the default
 *   customer: { name, phone, address },
 *   items: [{ description, rate }],   rows worth remembering for suggestions
 *   errors: [{ field, message }]
 * }}
 */
export const computeBill = (design, input, { numberLabel, issueDate, calculationVersion = 2 }) => {
  const round = calculationVersion === 1 ? legacyRoundTo : roundTo;
  const roundWhole = calculationVersion === 1 ? Math.round : (value) => roundTo(value, 0);
  const values = {};
  const errors = [];
  const customer = { name: null, phone: null, address: null };
  let date = issueDate;
  let itemsElement = null;

  const given = input && typeof input === 'object' ? input : {};

  for (const element of design.elements) {
    if (element.type === 'blank') {
      if (element.role === 'billNumber') {
        values[element.id] = numberLabel;
        continue;
      }
      // Worked out after every other spot, so it can use any of them.
      if (element.kind === 'calc') continue;
      let raw = given[element.id];
      if (isEmpty(raw) && element.role === 'billDate') raw = issueDate;
      if (isEmpty(raw) && !isEmpty(element.defaultValue)) raw = element.defaultValue;
      if (isEmpty(raw) || (typeof raw !== 'string' && typeof raw !== 'number')) {
        values[element.id] = null;
        continue;
      }
      const result = coerceBlank(element, raw, round);
      if (result.error) errors.push({ field: element.id, message: result.error });
      const value = result.error ? null : result.value;
      values[element.id] = value;

      if (element.role === 'billDate' && value) date = value;
      // Cut to what the customer record holds.
      if (element.role === 'customerName') customer.name = value ? value.slice(0, 150) : null;
      if (element.role === 'customerPhone') customer.phone = value ? value.slice(0, 20) : null;
      if (element.role === 'customerAddress') customer.address = value ? value.slice(0, 500) : null;
    } else if (element.type === 'image' && element.source === 'business.signature') {
      const raw = given[element.id];
      if (raw === 'none' || (typeof raw === 'string' && raw.length <= MAX_PICTURE_LENGTH && PICTURE_PATTERN.test(raw))) {
        values[element.id] = raw;
      } else if (!isEmpty(raw)) {
        errors.push({ field: element.id, message: 'The signature must be a PNG, JPEG, WebP or GIF picture under 1.5 MB' });
      }
    } else if (element.type === 'items') {
      itemsElement = element;
      values[element.id] = computeRows(element, given[element.id], errors, round);
    }
  }

  // A calculated spot reads the other spots, in whatever order they are on the page.
  const byId = new Map(design.elements.map((element) => [element.id, element]));
  const calcValues = new Map();
  const working = new Set();

  const calcValue = (element) => {
    if (calcValues.has(element.id)) return calcValues.get(element.id);
    const name = element.label || 'This calculated spot';
    if (working.has(element.id)) {
      errors.push({ field: element.id, message: `${name} can't use itself in its calculation` });
      calcValues.set(element.id, null);
      return null;
    }
    working.add(element.id);
    const calc = element.calc;
    let value = null;
    let problem = false;

    if (!calc || !Array.isArray(calc.terms) || calc.terms.length < 2) {
      errors.push({ field: element.id, message: `${name} needs at least two spots or numbers` });
      problem = true;
    }

    if (!problem) {
      const numbers = [];
      for (const term of calc.terms) {
        if (term && term.kind === 'value') {
          const number = Number(term.value);
          if (!Number.isFinite(number)) {
            errors.push({ field: element.id, message: `${name} has a number that isn't one` });
            problem = true;
            break;
          }
          numbers.push(term.percent ? number / 100 : number);
          continue;
        }
        const target = term && term.kind === 'field' ? byId.get(term.id) : null;
        if (!target || !isNumericSpot(target)) {
          errors.push({ field: element.id, message: `${name} uses a spot that isn't a number` });
          problem = true;
          break;
        }
        const number = target.kind === 'calc' ? calcValue(target) : values[target.id];
        if (number === null || number === undefined || !Number.isFinite(number)) {
          problem = true;
          break;
        }
        numbers.push(number);
      }

      if (!problem) {
        const rest = numbers.slice(1);
        switch (calc.operation) {
          case 'multiply':
            value = numbers.reduce((product, number) => product * number, 1);
            break;
          case 'add':
            value = numbers.reduce((sum, number) => sum + number, 0);
            break;
          case 'subtract':
            value = rest.reduce((left, number) => left - number, numbers[0]);
            break;
          case 'divide':
            if (rest.some((number) => number === 0)) {
              errors.push({ field: element.id, message: `${name} can't divide by zero` });
              problem = true;
            } else {
              value = rest.reduce((left, number) => left / number, numbers[0]);
            }
            break;
          default:
            errors.push({ field: element.id, message: `${name} has an unknown calculation` });
            problem = true;
        }
      }

      if (!problem) {
        value = round(value);
        if (!amountOk(value)) {
          errors.push({ field: element.id, message: `${name} is too large` });
          value = null;
        }
      }
    }

    working.delete(element.id);
    const result = problem ? null : value;
    calcValues.set(element.id, result);
    return result;
  };

  // What a calculation reads is not part of the bill's total itself; only what it works out is.
  const referenced = new Set();
  for (const element of design.elements) {
    if (element.type !== 'blank' || element.kind !== 'calc') continue;
    values[element.id] = calcValue(element);
    for (const term of element.calc?.terms ?? []) if (term?.kind === 'field') referenced.add(term.id);
  }

  const amountSpots = design.elements.filter(
    (element) => element.type === 'blank' && (element.kind === 'amount' || (element.kind === 'calc' && element.format !== 'number'))
  );
  const sumAmounts = (spots) => {
    let sum = null;
    for (const spot of spots) {
      const value = values[spot.id];
      if (typeof value === 'number' && Number.isFinite(value)) sum = round((sum ?? 0) + value);
    }
    return sum;
  };
  const roots = amountSpots.filter((spot) => !referenced.has(spot.id));
  const blankAmounts = roots.length ? sumAmounts(roots) : sumAmounts(amountSpots);

  // An empty bill isn't saved. With something to charge (items or an amount) it needs a charge;
  // otherwise at least one spot filled in. A template with nothing to fill in has no such rule.
  const amountSpot = amountSpots[0];
  const fillable = design.elements.filter(
    (element) =>
      (element.type === 'blank' && element.kind !== 'calc' && element.role !== 'billNumber' && element.role !== 'billDate') ||
      element.type === 'items'
  );
  if (itemsElement || amountSpot) {
    const charged = (itemsElement && values[itemsElement.id].some((row) => row.amount)) || Boolean(blankAmounts);
    if (!charged && !errors.length) {
      if (itemsElement) {
        errors.push({ field: itemsElement.id, message: 'This bill is empty. Add at least one item with an amount.' });
      } else {
        // A calculated total is read-only, so point at a spot the person can fill in.
        const source = amountSpot.kind === 'calc' ? fillable.find((element) => element.type === 'blank' && (element.kind === 'amount' || element.kind === 'number')) : null;
        errors.push({
          field: source?.id ?? amountSpot.id,
          message: source ? 'This bill is empty. Fill in the amounts it works out from.' : 'This bill is empty. Fill in the amount.',
        });
      }
    }
  } else if (fillable.length && !fillable.some((element) => !isEmpty(values[element.id]))) {
    errors.push({ field: fillable[0].id, message: 'This bill is empty. Fill in at least one spot.' });
  }

  let total = blankAmounts;
  if (itemsElement) {
    const subtotal = round(values[itemsElement.id].reduce((sum, row) => sum + (row.amount ?? 0), 0));
    total = subtotal;
    const totalsElement = design.elements.find((element) => element.type === 'totals');
    if (totalsElement) {
      values[totalsElement.id] = computeTotals(totalsElement, subtotal, given[totalsElement.id], errors, round, roundWhole);
      total = values[totalsElement.id].total;
    }
  }
  if (total !== null && !amountOk(total)) errors.push({ field: 'total', message: 'The total is too large' });

  const items = itemsElement
    ? values[itemsElement.id]
        .filter((row) => row.description)
        .map((row) => ({ description: row.description, rate: itemsElement.columns.rate ? row.rate : row.amount }))
    : [];

  return { values, total, issueDate: date, customer, items, errors };
};
