import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { FileText, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import BillFilters, { NO_FILTERS } from '../components/dashboard/BillFilters';
import BillList from '../components/BillList';
import LoadState from '../components/LoadState';
import Overview from '../components/dashboard/Overview';
import useApiData from '../hooks/useApiData';
import api from '../api/api';
import { formatMoney } from '../utils/format';
import { resolvePeriod, shiftMonth, thisMonthKey } from '../utils/period';

const PAGE_SIZE = 30;
const SWIPE_DISTANCE = 60;
const FIRST_PAGE = { items: [], next: 2, loading: false, error: null };

// Home: how this month went compared with the last, and the bills, filtered by period, customer,
// amount, template and status. On a phone, swiping across moves between months.
// ?customerId= opens it on one customer's bills (from the Customers page).
export default function BillsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [period, setPeriod] = useState(() => ({ kind: 'month', month: thisMonthKey() }));
  const [otherFilters, setFilters] = useState(NO_FILTERS);
  const customerId = searchParams.get('customerId') ?? '';
  const filters = { ...otherFilters, customerId };
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [paging, setPaging] = useState({ ...FIRST_PAGE, identity: '' });
  const loadingMore = useRef(null);
  const [showFilters, setShowFilters] = useState(false);
  const [slide, setSlide] = useState(null); // 'left' | 'right' after a month change, for the animation
  const touch = useRef(null);

  // Search after a short pause in typing, not on every key.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const span = resolvePeriod(period);
  // The overview counts what the list shows (except cancelled bills, which never count).
  const { status, ...scope } = filters;
  const scopeKey = JSON.stringify(scope);
  const filterKey = JSON.stringify(filters);
  const billIdentity = JSON.stringify([query, span.from, span.to, filterKey]);
  const extra = paging.identity === billIdentity ? paging : FIRST_PAGE;
  const billParams = { search: query, from: span.from, to: span.to, ...filters, pageSize: PAGE_SIZE };
  const current = useApiData(() => api.get('/invoices/summary', { params: { from: span.from ?? '2000-01-01', to: span.to, ...scope } }), [span.from, span.to, scopeKey], JSON.stringify([span.from, span.to, scopeKey]));
  const previous = useApiData(
    () => (span.previous ? api.get('/invoices/summary', { params: { from: span.previous.from, to: span.previous.to, ...scope } }) : Promise.resolve(null)),
    [span.previous?.from, span.previous?.to, scopeKey],
    JSON.stringify([span.previous?.from, span.previous?.to, scopeKey])
  );
  const bills = useApiData(
    () => api.get('/invoices', { params: billParams }),
    [],
    billIdentity
  );
  const customers = useApiData(() => api.get('/customers'), []);
  const templates = useApiData(() => api.get('/templates'), []);
  const loadMore = async () => {
    if (loadingMore.current?.identity === billIdentity) return;
    const request = { identity: billIdentity };
    loadingMore.current = request;
    setPaging({ ...extra, identity: billIdentity, loading: true, error: null });
    try {
      const page = await api.get('/invoices', { params: { ...billParams, page: extra.next } });
      if (loadingMore.current !== request) return;
      setPaging({ identity: billIdentity, items: [...extra.items, ...page.items], next: extra.next + 1, loading: false, error: null });
    } catch (err) {
      if (loadingMore.current === request) setPaging({ ...extra, identity: billIdentity, loading: false, error: err.message });
    } finally {
      if (loadingMore.current === request) loadingMore.current = null;
    }
  };

  const isMonth = period.kind === 'month';
  const atThisMonth = isMonth && period.month === thisMonthKey();
  const moveMonth = (by) => {
    if (!isMonth || (by > 0 && atThisMonth)) return;
    loadingMore.current = null;
    setPaging({ ...FIRST_PAGE, identity: '' });
    setSlide(by > 0 ? 'left' : 'right');
    setPeriod({ kind: 'month', month: shiftMonth(period.month, by) });
  };

  // Swiping across (not up and down) moves between months.
  const onTouchStart = (event) => {
    if (event.target.closest('input, select, textarea, .sheet')) return;
    touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  };
  const onTouchEnd = (event) => {
    if (!touch.current) return;
    const dx = event.changedTouches[0].clientX - touch.current.x;
    const dy = event.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.5) moveMonth(dx < 0 ? 1 : -1);
  };

  const apply = (nextPeriod, nextFilters) => {
    setSlide(null);
    setPeriod(nextPeriod);
    setFilters(nextFilters);
    loadingMore.current = null;
    setPaging({ ...FIRST_PAGE, identity: '' });
    if (nextFilters.customerId !== customerId) {
      const next = new URLSearchParams(searchParams);
      if (nextFilters.customerId) next.set('customerId', nextFilters.customerId);
      else next.delete('customerId');
      setSearchParams(next);
    }
  };
  const clear = (patch) => apply(period, { ...filters, ...patch });

  // What is filtered, as removable chips (the period shows in the overview's title).
  const chips = [];
  if (!isMonth) chips.push({ key: 'period', label: span.label, clear: () => apply({ kind: 'month', month: thisMonthKey() }, filters) });
  if (filters.customerId) {
    const name = customers.data?.find((customer) => String(customer.id) === String(filters.customerId))?.name;
    chips.push({ key: 'customer', label: name ?? 'One customer', clear: () => clear({ customerId: '' }) });
  }
  if (filters.minTotal !== '' || filters.maxTotal !== '') {
    const min = filters.minTotal !== '' && formatMoney(Number(filters.minTotal), filters.currency);
    const max = filters.maxTotal !== '' && formatMoney(Number(filters.maxTotal), filters.currency);
    chips.push({ key: 'amount', label: min && max ? `${min} – ${max}` : min ? `At least ${min}` : `At most ${max}`, clear: () => clear({ minTotal: '', maxTotal: '' }) });
  }
  if (filters.currency) chips.push({ key: 'currency', label: filters.currency, clear: () => clear({ currency: '', minTotal: '', maxTotal: '' }) });
  if (filters.templateId) {
    const name = templates.data?.find((template) => String(template.id) === String(filters.templateId))?.name;
    chips.push({ key: 'template', label: name ?? 'One template', clear: () => clear({ templateId: '' }) });
  }
  if (filters.status) chips.push({ key: 'status', label: filters.status === 'void' ? 'Cancelled only' : 'Active only', clear: () => clear({ status: '' }) });

  const firstTime = bills.data?.total === 0 && current.data?.count === 0 && atThisMonth && !query && chips.length === 0 && previous.data?.count === 0;

  return (
    <AppShell
      title="Bills"
      actions={
        <Link to="/bills/new" className="btn btn--primary hide-on-phone">
          <Plus size={18} /> New bill
        </Link>
      }
    >
      <div className="dash" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <Overview
          span={span}
          current={current.data}
          previous={span.previous ? previous.data : null}
          loading={current.loading || previous.loading}
          error={current.error || (span.previous && previous.error)}
          onPrevious={isMonth ? () => moveMonth(-1) : null}
          onNext={isMonth && !atThisMonth ? () => moveMonth(1) : null}
          slide={slide}
        />
        {isMonth && <p className="dash__swipe-hint">Swipe left or right to see other months</p>}

        {firstTime ? (
          <div className="empty-state">
            <span className="empty-state__icon">
              <FileText size={28} strokeWidth={1.6} />
            </span>
            <h2>Make your first bill</h2>
            <p>Choose a template, add your items and save a PDF for your customer.</p>
            <Link to="/bills/new" className="btn btn--primary btn--lg">
              <Plus size={18} /> New bill
            </Link>
          </div>
        ) : (
          <>
            <div className="toolbar">
              <label className="search">
                <Search size={16} />
                <input type="search" aria-label="Search by name or bill number" placeholder="Search by name or bill number" value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
              <button type="button" className={`btn btn--secondary toolbar__filters${chips.length ? ' is-on' : ''}`} onClick={() => setShowFilters(true)}>
                <SlidersHorizontal size={16} /> Filters{chips.length ? ` · ${chips.length}` : ''}
              </button>
            </div>
            {(chips.length > 0 || !atThisMonth) && (
              <div className="chips">
                {chips.map((chip) => (
                  <button key={chip.key} type="button" className="chip is-on" aria-label={`Remove filter: ${chip.label}`} onClick={chip.clear}>
                    {chip.label} <X size={14} />
                  </button>
                ))}
                {isMonth && !atThisMonth && (
                  <button type="button" className="chip" onClick={() => apply({ kind: 'month', month: thisMonthKey() }, filters)}>
                    Back to this month
                  </button>
                )}
              </div>
            )}
            <LoadState
              loading={bills.loading}
              error={bills.error}
              hasData={Boolean(bills.data)}
              isEmpty={bills.data?.total === 0}
              emptyText={query || chips.length ? 'No bills match these filters.' : `No bills in ${span.label}.`}
            >
              {bills.data && (
                <>
                  <BillList bills={[...new Map([...bills.data.items, ...extra.items].map((bill) => [bill.id, bill])).values()]} />
                  {extra.error && <p className="error-text" role="alert">{extra.error}</p>}
                  {bills.data.items.length + extra.items.length < bills.data.total && (
                    <button type="button" className="btn btn--secondary btn--block" disabled={extra.loading} onClick={loadMore}>
                      {extra.loading ? 'Loading…' : 'Show more'}
                    </button>
                  )}
                </>
              )}
            </LoadState>
          </>
        )}
      </div>

      <BillFilters
        open={showFilters}
        onClose={() => setShowFilters(false)}
        period={period}
        filters={filters}
        customers={customers.data ?? []}
        templates={templates.data ?? []}
        onApply={apply}
      />

      {!firstTime && (
        <Link to="/bills/new" className="fab" aria-label="New bill">
          <Plus size={26} />
        </Link>
      )}
    </AppShell>
  );
}
