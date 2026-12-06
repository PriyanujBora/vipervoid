import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, PenLine } from 'lucide-react';
import FillPanel from './FillPanel';
import PaperView from '../paper/PaperView';
import DiscardChanges from '../DiscardChanges';
import { businessPayload } from '../BusinessForm';
import ThemeSwitch from '../ui/ThemeSwitch';
import api from '../../api/api';
import useWorkspace from '../../hooks/useWorkspace';
import useMediaQuery, { PHONE_QUERY } from '../../hooks/useMediaQuery';
import useToast from '../../hooks/useToast';
import { computeBill } from '../../utils/bill';
import { rowsForEditing } from '../../utils/bill-rows';
import { fillSpots } from '../../utils/design';
import { fileToImageDataUrl } from '../../utils/image';
import { formatDay, formatMoney, todayDay } from '../../utils/format';

const CUSTOMER_FIELDS = { customerName: 'name', customerPhone: 'phone', customerAddress: 'address' };
const belongsTo = (field, id) => field === id || field.startsWith(`${id}.`);
const issueRequestId = () => {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = [...bytes].map((part) => part.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

/**
 * Filling in a bill on its own page. On a computer every highlighted spot is typed into in place;
 * on a phone, tapping a spot opens a panel at the bottom that walks through them. Picking a known
 * customer fills in their details and last time's amounts.
 */
export default function BillEditor({ design, business, numberLabel, initial, templateId, invoiceId, issueDate = todayDay(), title, subtitle, customers, savedItems }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, setBusiness } = useWorkspace();
  const phone = useMediaQuery(PHONE_QUERY);
  const [input, setInput] = useState(initial);
  const [touched, setTouched] = useState(() => new Set());
  const [showErrors, setShowErrors] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [active, setActive] = useState(null);
  const [saving, setSaving] = useState(false);
  const [retryIssue, setRetryIssue] = useState(false);
  const pendingIssue = useRef(null);
  const saved = useRef(false);
  const savingRef = useRef(false);
  const customerRequest = useRef(0);
  const signatureRequest = useRef(0);
  const changedFields = useRef(new Set());
  const previousAutofill = useRef(new Map());
  const mounted = useRef(false);
  const fillOpener = useRef(null);
  const fillButton = useRef(null);

  const currency = design.settings?.currency ?? 'INR';
  const bill = useMemo(() => computeBill(design, input, {
    numberLabel,
    issueDate,
    calculationVersion: invoiceId ? design.settings?.calculationVersion ?? 1 : undefined,
  }), [design, input, numberLabel, issueDate, invoiceId]);
  const spots = useMemo(() => fillSpots(design), [design]);
  const errors = showErrors ? { ...Object.fromEntries(bill.errors.map((error) => [error.field, error.message])), ...serverErrors } : {};
  const dirty = touched.size > 0;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  // On a phone, keep the spot being filled in visible above the panel.
  useEffect(() => {
    if (active) document.querySelector(`[data-el="${CSS.escape(active)}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    else {
      if (fillOpener.current) {
        const target = fillOpener.current.isConnected ? fillOpener.current : fillButton.current;
        target?.focus({ preventScroll: true });
      }
      fillOpener.current = null;
    }
  }, [active]);

  const openSpot = (id) => {
    if (!active && id) fillOpener.current = document.activeElement;
    setActive(id);
  };

  const change = (id, value) => {
    if (savingRef.current || pendingIssue.current) return;
    changedFields.current.add(id);
    previousAutofill.current.delete(id);
    const element = design.elements.find((item) => item.id === id);
    if (element?.role === 'customerName') customerRequest.current += 1;
    setInput((current) => ({ ...current, [id]: value }));
    setTouched((current) => new Set(current).add(id));
    setServerErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !belongsTo(field, id))));
  };

  // The customer's details from their record, then (on a new bill) last time's amounts.
  const pickCustomer = async (customer) => {
    if (savingRef.current || pendingIssue.current) return;
    const request = ++customerRequest.current;
    const contact = {};
    for (const element of design.elements) {
      const field = element.type === 'blank' && CUSTOMER_FIELDS[element.role];
      if (field) contact[element.id] = customer[field] ?? '';
    }
    const previous = Object.fromEntries(previousAutofill.current);
    previousAutofill.current.clear();
    setInput((current) => ({ ...current, ...previous, ...contact }));
    setTouched((current) => new Set([...current, ...Object.keys(contact)]));
    setServerErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in contact))));
    if (invoiceId) return;

    try {
      const last = await api.get('/invoices/last-values', { params: { templateId, customerId: customer.id } });
      if (!last || !mounted.current || savingRef.current || request !== customerRequest.current) return;
      const filled = {};
      for (const element of design.elements) {
        if (changedFields.current.has(element.id) || last.values[element.id] === undefined) continue;
        if (element.type === 'blank' && !element.role && element.kind !== 'date' && element.kind !== 'month' && element.kind !== 'calc') {
          filled[element.id] = last.values[element.id] ?? '';
        }
        if (element.type === 'items') filled[element.id] = rowsForEditing(last.values[element.id]);
      }
      if (!Object.keys(filled).length) return;
      const rollback = Object.fromEntries(Object.keys(filled).map((key) => [key, Object.hasOwn(previous, key) ? previous[key] : input[key]]));
      previousAutofill.current = new Map(Object.entries(rollback));
      setInput((current) => ({ ...current, ...filled }));
      toast(`Filled in from ${last.numberLabel} (${formatDay(last.issueDate)}). Check the amounts.`, {
        tone: 'info',
        action: { label: 'Undo', onClick: () => {
          if (!mounted.current || savingRef.current || request !== customerRequest.current) return;
          previousAutofill.current.clear();
          setInput((current) => Object.fromEntries(Object.entries(current).map(([key, value]) => [
            key, Object.hasOwn(filled, key) && value === filled[key] && !changedFields.current.has(key) ? rollback[key] : value,
          ])));
        } },
      });
    } catch {
      // Starting from last time's bill is only a convenience.
    }
  };

  // A signature picked on a new bill when none is saved yet becomes the saved one, so the next bills
  // have it by themselves. Otherwise it is for this bill only.
  const uploadSignature = async (id, file) => {
    const request = ++signatureRequest.current;
    try {
      const { src } = await fileToImageDataUrl(file, 600);
      if (!mounted.current || savingRef.current || pendingIssue.current || request !== signatureRequest.current) return;
      if (!invoiceId && user.business?.name && !user.business.signature) {
        setBusiness(await api.put('/business', businessPayload({ ...user.business, signature: src })));
        if (mounted.current && request === signatureRequest.current) change(id, '');
        toast('Signature saved. New bills will have it already.');
      } else {
        change(id, src);
      }
    } catch (err) {
      toast(err.message, { tone: 'error' });
    }
  };

  const save = async () => {
    if (savingRef.current) return;
    if (bill.errors.length > 0) {
      setShowErrors(true);
      toast(bill.errors[0].message, { tone: 'error' });
      if (phone) setActive(spots.find((spot) => belongsTo(bill.errors[0].field, spot.id))?.id ?? null);
      return;
    }
    savingRef.current = true;
    customerRequest.current += 1;
    signatureRequest.current += 1;
    setSaving(true);
    try {
      if (!invoiceId) pendingIssue.current ??= { templateId, issueDate, values: input, requestId: issueRequestId() };
      const result = invoiceId
        ? await api.put(`/invoices/${invoiceId}`, { values: input })
        : await api.post('/invoices', pendingIssue.current);
      if (!mounted.current) return;
      saved.current = true;
      pendingIssue.current = null;
      if (mounted.current) navigate(`/bills/${result.id}`, { replace: true, state: { justSaved: true } });
    } catch (err) {
      if (!mounted.current) return;
      if (err.status >= 400 && err.status < 500 && err.status !== 408 && err.status !== 429) pendingIssue.current = null;
      setRetryIssue(Boolean(pendingIssue.current));
      if (err.details) {
        setServerErrors(Object.fromEntries(err.details.map((detail) => [detail.field, detail.message])));
        setShowErrors(true);
      }
      toast(pendingIssue.current ? 'The invoice save could not be confirmed. Retry to check it without creating a second invoice.' : err.message, { tone: 'error' });
      savingRef.current = false;
      setSaving(false);
    }
  };

  const leave = () => {
    navigate(invoiceId ? `/bills/${invoiceId}` : '/');
  };

  const firstEmpty = spots.find((spot) => {
    const value = input[spot.id];
    if (spot.type === 'items') return !value?.length;
    if (spot.type === 'discount') return false;
    return value === '' || value === undefined || value === null;
  });

  const fill = {
    inline: !phone,
    active,
    errors,
    customers,
    savedItems,
    onBlank: change,
    onRows: change,
    onDiscount: (id, value) => change(id, { discount: value }),
    onTap: openSpot,
    onPickCustomer: pickCustomer,
    onSignature: change,
    onSignatureFile: uploadSignature,
  };

  return (
    <div className={`editor${active ? ' has-panel' : ''}`}>
      <title>{`${title} · Invoice Maker`}</title>
      <DiscardChanges dirty={dirty || retryIssue} saving={saving} saved={saved} />
      <header className="editor__bar">
        <button type="button" className="icon-button" aria-label="Back" onClick={leave} disabled={saving}>
          <ArrowLeft size={20} />
        </button>
        <div className="editor__heading">
          <strong>{title}</strong>
          <span>{subtitle}</span>
        </div>
        <span className="editor__total">{bill.total !== null && formatMoney(bill.total, currency)}</span>
        <ThemeSwitch compact className="editor__theme" />
        <button type="button" className="btn btn--primary" disabled={saving} onClick={save}>
          {saving ? 'Saving…' : retryIssue ? 'Retry save' : 'Save'}
        </button>
      </header>

      <p className="editor__hint">
        <PenLine size={15} />
        {phone ? 'Tap the highlighted spots to fill them in.' : 'Click the highlighted spots on the bill and type.'}
      </p>

      <div className="editor__stage" inert={saving || retryIssue}>
        <PaperView design={design} business={business} bill={bill} input={input} mode="fill" fill={fill} maxScale={1.3} className="editor__paper" />
      </div>

      {phone && (!active || retryIssue) && (
        <div className="editor__dock">
          <span className="editor__dock-total">{bill.total !== null && formatMoney(bill.total, currency)}</span>
          <button ref={fillButton} type="button" className="btn btn--secondary" disabled={saving || retryIssue} onClick={() => openSpot((firstEmpty ?? spots[0])?.id ?? null)}>
            Fill in
          </button>
          <button type="button" className="btn btn--primary" disabled={saving} onClick={save}>
            {saving ? 'Saving…' : retryIssue ? 'Retry save' : 'Save'}
          </button>
        </div>
      )}

      {phone && active && !saving && !retryIssue && (
        <FillPanel
          spots={spots}
          active={active}
          design={design}
          input={input}
          errors={errors}
          currency={currency}
          customers={customers}
          savedItems={savedItems}
          onActive={setActive}
          onBlank={change}
          onRows={change}
          onDiscount={fill.onDiscount}
          onPickCustomer={pickCustomer}
        />
      )}
    </div>
  );
}
