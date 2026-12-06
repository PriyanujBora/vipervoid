import { Calculator, ChevronLeft, ChevronRight, FileText, History, Wallet } from 'lucide-react';
import StatCard from './StatCard';
import LoadState from '../LoadState';
import { formatMoney, formatShortMoney } from '../../utils/format';

const average = (summary) => (summary?.count ? summary.total / summary.count : 0);
// This period as a % of the one before, and the change in %; null when there is nothing before.
const share = (current, previous) => (previous ? (current / previous) * 100 : null);
const change = (current, previous) => (previous ? ((current - previous) / previous) * 100 : null);

/**
 * How the period went, as a row of cards: the total billed, the period before (with a ring showing
 * this one as a % of it), the number of bills and the average bill. For months, arrows (and swiping,
 * on phones) move to the month before or after.
 */
export default function Overview({ span, current, previous, loading, error, onPrevious, onNext, slide }) {
  const breakdown = (summary) => summary?.byCurrency?.length
    ? summary.byCurrency
    : summary?.count && summary.total !== null
      ? [{ ...summary, currency: summary.currency ?? 'INR' }]
      : [];
  const groups = breakdown(current);
  const earlier = breakdown(previous);
  const currencies = [...new Set([...groups, ...earlier].map(({ currency }) => currency))];
  if (!currencies.length) currencies.push(current?.currency ?? 'INR');
  const before = span.previous?.label;
  const vs = `than ${before}`;

  return (
    <section className={`overview${slide ? ` overview--slide-${slide}` : ''}`} aria-label={`Bills, ${span.label}`}>
      <div className="overview__head">
        {onPrevious && (
          <button type="button" className="icon-button" aria-label="Month before" onClick={onPrevious}>
            <ChevronLeft size={20} />
          </button>
        )}
        <h2 className="overview__period">{span.label}</h2>
        {onPrevious && (
          <button type="button" className="icon-button" aria-label="Month after" disabled={!onNext} onClick={onNext}>
            <ChevronRight size={20} />
          </button>
        )}
      </div>

      <LoadState loading={loading} error={error} hasData={Boolean(current) && !loading}>
      {current && <div className="stat-cards">
        {currencies.map((currency) => {
          const period = groups.find((item) => item.currency === currency) ?? { total: 0, count: 0 };
          const prior = earlier.find((item) => item.currency === currency);
          const delta = prior ? change(period.total, prior.total) : null;
          const label = currencies.length > 1 ? ` (${currency})` : '';
          return (
            <CurrencyCards
              key={currency}
              currency={currency}
              label={label}
              before={before}
              period={period}
              prior={prior}
              delta={delta}
              changeLabel={delta >= 0 ? `more ${vs}` : `less ${vs}`}
            />
          );
        })}
        <StatCard
          icon={FileText}
          tone="green"
          value={current.count}
          label="Bills"
          note={previous?.count ? `${previous.count} in ${before}` : null}
          ring={share(current.count, previous?.count)}
        />
      </div>}
      </LoadState>
    </section>
  );
}

function CurrencyCards({ currency, label, before, period, prior, delta, changeLabel }) {
  return (
    <>
      <StatCard
        icon={Wallet}
        tone="indigo"
        value={formatShortMoney(period.total, currency)}
        title={formatMoney(period.total, currency)}
        label={`Total billed${label}`}
        badge={`${period.count} bill${period.count === 1 ? '' : 's'}`}
        change={delta}
        changeLabel={changeLabel}
      />
      {before && (
        <StatCard
          icon={History}
          tone="teal"
          value={prior ? formatShortMoney(prior.total, currency) : '—'}
          title={prior ? formatMoney(prior.total, currency) : undefined}
          label={prior ? `Billed in ${before}${label}` : `No bills in ${before}${label}`}
          ring={share(period.total, prior?.total)}
        />
      )}
      <StatCard
        icon={Calculator}
        tone="orange"
        value={period.count ? formatShortMoney(average(period), currency) : '—'}
        title={period.count ? formatMoney(average(period), currency) : undefined}
        label={`Average bill${label}`}
        note={prior ? `${formatShortMoney(average(prior), currency)} in ${before}` : null}
        ring={prior && period.count ? share(average(period), average(prior)) : null}
      />
    </>
  );
}
