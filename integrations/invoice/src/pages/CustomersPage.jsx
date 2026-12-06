import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { Phone, Plus, Search } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import LoadState from '../components/LoadState';
import Sheet from '../components/ui/Sheet';
import useApiData from '../hooks/useApiData';
import api from '../api/api';
import { formatDay } from '../utils/format';

const EMPTY = { name: '', phone: '', address: '', notes: '' };

// People bills go to. They are remembered from the name on each bill; here their phone and address
// can be fixed, or someone added before their first bill.
export default function CustomersPage() {
  const [search, setSearch] = useState('');
  const customers = useApiData(() => api.get('/customers', { params: { search: search.trim() } }), [], search.trim());
  const [editing, setEditing] = useState(null); // a customer, or EMPTY for a new one
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);
  const saving = useRef(false);

  const open = (customer) => {
    setEditing(customer);
    setFormError(null);
    setForm(Object.fromEntries(Object.keys(EMPTY).map((key) => [key, customer[key] ?? ''])));
  };

  const set = (key) => (event) => {
    const value = event.target.value;
    setFormError(null);
    setForm((current) => ({ ...current, [key]: value }));
  };

  const save = async () => {
    if (saving.current) return;
    if (!form.name.trim()) return setFormError('Enter a name.');
    saving.current = true;
    setBusy(true);
    setFormError(null);
    try {
      if (editing.id) {
        // An emptied box clears what was stored.
        await api.patch(`/customers/${editing.id}`, Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim() || null])));
      } else {
        await api.post('/customers', Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim() || undefined])));
      }
      setEditing(null);
      customers.reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const toggleActive = async () => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setFormError(null);
    try {
      await api.patch(`/customers/${editing.id}`, { isActive: !editing.isActive });
      setEditing(null);
      customers.reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="Customers"
      actions={
        <button type="button" className="btn btn--primary" onClick={() => open(EMPTY)}>
          <Plus size={18} /> Add
        </button>
      }
    >
      <div className="toolbar">
        <label className="search">
          <Search size={16} />
          <input type="search" aria-label="Search by name or phone" placeholder="Search by name or phone" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
      </div>
      <LoadState
        loading={customers.loading}
        error={customers.error}
        hasData={Boolean(customers.data)}
        isEmpty={customers.data?.length === 0}
        emptyText={search ? 'No one matches.' : 'Customers appear here as you bill them.'}
      >
        {customers.data && (
          <ul className="list">
            {customers.data.map((customer) => (
              <li key={customer.id}>
                <button type="button" className={`list__row${customer.isActive ? '' : ' is-void'}`} onClick={() => open(customer)}>
                  <span className="avatar" aria-hidden="true">
                    {customer.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="list__main">
                    <span className="list__title">
                      {customer.name} {!customer.isActive && <span className="badge badge--muted">Inactive</span>}
                    </span>
                    <span className="list__sub">
                      {[customer.phone, customer.address].filter(Boolean).join(' · ') || 'No phone yet'}
                    </span>
                  </span>
                  <span className="list__end list__end--muted">
                    {customer.invoiceCount} bill{customer.invoiceCount === 1 ? '' : 's'}
                    {customer.lastInvoiceDate && <small>{formatDay(customer.lastInvoiceDate)}</small>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </LoadState>

      <Sheet
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        busy={busy}
        title={editing?.id ? editing.name : 'New customer'}
        footer={
          <>
            {editing?.id && (
              <button type="button" className="btn btn--ghost" disabled={busy} onClick={toggleActive}>
                {editing.isActive ? 'Deactivate' : 'Activate'}
              </button>
            )}
            <button type="button" className="btn btn--primary" disabled={busy} onClick={save}>
              {busy ? 'Saving…' : 'Save'}
            </button>
          </>
        }
      >
        <div className="form" inert={busy}>
          {formError && <p className="error-text" role="alert">{formError}</p>}
          <label className="field">
            <span className="field__label">Name</span>
            <input className="input" value={form.name} maxLength={150} onChange={set('name')} autoFocus />
          </label>
          <label className="field">
            <span className="field__label">WhatsApp / phone</span>
            <input className="input" type="tel" inputMode="tel" value={form.phone} maxLength={20} onChange={set('phone')} />
          </label>
          <label className="field">
            <span className="field__label">Address</span>
            <textarea className="input" rows={2} value={form.address} maxLength={500} onChange={set('address')} />
          </label>
          <label className="field">
            <span className="field__label">Notes</span>
            <input className="input" value={form.notes} maxLength={500} placeholder="e.g. Flat 2B, since March" onChange={set('notes')} />
          </label>
          {editing?.id && (
            <div className="sheet__links">
              <Link to={`/?customerId=${editing.id}`}>See their bills</Link>
              {editing.phone && (
                <a href={`tel:${editing.phone}`}>
                  <Phone size={14} /> Call
                </a>
              )}
            </div>
          )}
        </div>
      </Sheet>
    </AppShell>
  );
}
