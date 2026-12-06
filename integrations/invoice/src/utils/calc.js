// Calculated spots: a blank whose value is worked out from other spots on the page, e.g.
// Unit price × Units = Total. The editor's guided builder writes `element.calc`; the bill
// calculator (src/utils/bill.js, and the backend's util/bill.js) works it out on every bill.
//
//   { operation: 'multiply' | 'add' | 'subtract' | 'divide',
//     terms: [{ kind: 'field', id: 'e1' }, { kind: 'value', value: 18, percent: true }] }

export const CALC_OPERATIONS = [
  { value: 'multiply', label: 'Multiply (×)' },
  { value: 'add', label: 'Add (+)' },
  { value: 'subtract', label: 'Subtract (−)' },
  { value: 'divide', label: 'Divide (÷)' },
];

export const CALC_SYMBOLS = { multiply: '×', add: '+', subtract: '−', divide: '÷' };

// Spots a calculation can use as a term.
export const NUMERIC_KINDS = ['number', 'amount', 'calc'];

export const isNumericSpot = (element) => element?.type === 'blank' && NUMERIC_KINDS.includes(element.kind);

// The spots a calculation reads, in order.
export const calcFieldIds = (element) =>
  (element?.calc?.terms ?? []).filter((term) => term?.kind === 'field' && typeof term.id === 'string').map((term) => term.id);

/**
 * Whether `element` (a calculated spot) reads `targetId`, directly or through other calculated
 * spots. The builder uses it to keep a calculation from ending up using itself.
 */
export const calcUses = (element, targetId, design, seen = new Set()) => {
  if (!element || element.kind !== 'calc' || seen.has(element.id)) return false;
  seen.add(element.id);
  return calcFieldIds(element).some((id) => {
    if (id === targetId) return true;
    return calcUses(design.elements.find((candidate) => candidate.id === id), targetId, design, seen);
  });
};

// A spot's name in the builder: its hint, or what it holds.
export const calcSpotName = (element) =>
  element?.label?.trim() || (element?.kind === 'number' || element?.format === 'number' ? 'Number' : 'Amount');

// What a newly made calculated spot starts with: the first two number spots on the page, or the
// first one times 1.
export const defaultCalc = (design, elementId) => {
  const spots = design.elements.filter((element) => isNumericSpot(element) && element.id !== elementId);
  const terms = spots.slice(0, 2).map((element) => ({ kind: 'field', id: element.id }));
  while (terms.length < 2) terms.push({ kind: 'value', value: 1, percent: false });
  return { operation: 'multiply', terms };
};

// One term in words, for the builder's preview: "Unit price", "18%".
export const calcTermName = (term, design) => {
  if (!term) return '…';
  if (term.kind === 'value') return term.percent ? `${term.value}%` : String(term.value);
  const element = design.elements.find((candidate) => candidate.id === term.id);
  return element ? calcSpotName(element) : 'Missing spot';
};

// "Unit price × Units", shown under the builder.
export const calcPreview = (element, design) => {
  const terms = element?.calc?.terms ?? [];
  if (terms.length === 0) return '';
  const symbol = CALC_SYMBOLS[element.calc.operation] ?? '×';
  return terms.map((term) => calcTermName(term, design)).join(` ${symbol} `);
};
