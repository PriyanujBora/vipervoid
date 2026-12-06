import { formatDay, formatMonth, todayDay } from './format';

// The time span the Bills page looks at, and the span it is compared with.
//   { kind: 'month', month: '2026-11' }   a calendar month (the default: this month)
//   { kind: 'day', day: '2026-11-01' }
//   { kind: 'range', from, to }
//   { kind: 'last3' }                      this month and the two before
//   { kind: 'year' }                       1 January to today
//   { kind: 'all' }
// Dates are local calendar days as 'YYYY-MM-DD'.

const pad = (n) => String(n).padStart(2, '0');
const toDay = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const parseDay = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (day, days) => {
  const date = parseDay(day);
  date.setDate(date.getDate() + days);
  return toDay(date);
};

export const thisMonthKey = () => todayDay().slice(0, 7);

export const shiftMonth = (month, by) => {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(y, m - 1 + by, 1);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
};

const monthRange = (month) => {
  const [y, m] = month.split('-').map(Number);
  return { from: `${month}-01`, to: toDay(new Date(y, m, 0)) };
};

const daysBetween = (from, to) => Math.round((parseDay(to) - parseDay(from)) / 86400000) + 1;

const shortDay = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

/**
 * { from, to, label, previous: { from, to, label } | null } for a period. `from` / `to` are null for
 * all time. `previous` is the span just before, of the same length, for "vs last month".
 */
export const resolvePeriod = (period) => {
  const today = todayDay();
  switch (period.kind) {
    case 'month': {
      const before = shiftMonth(period.month, -1);
      return {
        ...monthRange(period.month),
        label: formatMonth(period.month),
        previous: { ...monthRange(before), label: formatMonth(before).split(' ')[0] },
      };
    }
    case 'day':
      return {
        from: period.day,
        to: period.day,
        label: formatDay(period.day),
        previous: { from: addDays(period.day, -1), to: addDays(period.day, -1), label: 'the day before' },
      };
    case 'range': {
      const length = daysBetween(period.from, period.to);
      return {
        from: period.from,
        to: period.to,
        label: `${shortDay.format(parseDay(period.from))} – ${formatDay(period.to)}`,
        previous: { from: addDays(period.from, -length), to: addDays(period.from, -1), label: `the ${length} days before` },
      };
    }
    case 'last3': {
      const month = thisMonthKey();
      return {
        from: `${shiftMonth(month, -2)}-01`,
        to: today,
        label: 'Last 3 months',
        previous: { from: `${shiftMonth(month, -5)}-01`, to: monthRange(shiftMonth(month, -3)).to, label: 'the 3 months before' },
      };
    }
    case 'year': {
      const year = Number(today.slice(0, 4));
      const previousDay = today.endsWith('-02-29') ? '-02-28' : today.slice(4);
      return {
        from: `${year}-01-01`,
        to: today,
        label: `This year (${year})`,
        previous: { from: `${year - 1}-01-01`, to: `${year - 1}${previousDay}`, label: 'this time last year' },
      };
    }
    default:
      return { from: null, to: null, label: 'All time', previous: null };
  }
};
