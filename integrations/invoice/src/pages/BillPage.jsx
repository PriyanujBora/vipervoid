import { useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Ban, CircleCheck, Copy, Pencil } from 'lucide-react';
import LoadState from '../components/LoadState';
import Menu from '../components/ui/Menu';
import Sheet from '../components/ui/Sheet';
import PaperView from '../components/paper/PaperView';
import PrintArea from '../components/bill/PrintArea';
import ShareActions from '../components/bill/ShareActions';
import useApiData from '../hooks/useApiData';
import useBillPdf from '../hooks/useBillPdf';
import useToast from '../hooks/useToast';
import api from '../api/api';
import { formatDateTime, formatDay, formatMoney } from '../utils/format';
import { printPaper } from '../utils/share';

// A saved bill: how it looks, and the ways to send it.
export default function BillPage() {
  const { id } = useParams();
  return <BillDetail key={id} id={id} />;
}

function BillDetail({ id }) {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const invoice = useApiData(() => api.get(`/invoices/${id}`), [id]);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [cancelError, setCancelError] = useState(null);
  const [busy, setBusy] = useState(false);
  const printRef = useRef(null);
  const cancellingRequest = useRef(false);

  const data = invoice.data;
  const bill = useMemo(
    () => data && ({ values: data.values, total: data.total }),
    [data]
  );
  const pdf = useBillPdf(data?.status === 'issued' ? data : null, bill);
  const isVoid = data?.status === 'void';

  const cancelBill = async () => {
    if (cancellingRequest.current) return;
    cancellingRequest.current = true;
    setBusy(true);
    setCancelError(null);
    try {
      invoice.setData(await api.post(`/invoices/${id}/void`, { reason: reason.trim() || undefined }));
      setCancelling(false);
      toast('Bill cancelled');
    } catch (err) {
      setCancelError(err.message);
    } finally {
      cancellingRequest.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="bill-page">
      <title>{`${data?.numberLabel ?? 'Bill'} · Invoice Maker`}</title>
      <header className="editor__bar">
        <Link to="/" className="icon-button" aria-label="All bills">
          <ArrowLeft size={20} />
        </Link>
        <div className="editor__heading">
          <strong>
            {data?.numberLabel ?? 'Bill'} {isVoid && <span className="badge badge--danger">Cancelled</span>}
          </strong>
          {data && (
            <span>
              {data.customerName || 'No name'} · {formatDay(data.issueDate)}
            </span>
          )}
        </div>
        {data && !isVoid && (
          <>
            <Link to={`/bills/${id}/edit`} className="btn btn--secondary btn--sm">
              <Pencil size={15} /> Edit
            </Link>
            <Menu
              items={[
                {
                  label: 'New bill like this',
                  icon: Copy,
                  onClick: () => navigate(`/bills/new/${data.templateId}`, { state: { copyFrom: data.values } }),
                },
                { label: 'Cancel this bill', icon: Ban, danger: true, onClick: () => {
                  setReason('');
                  setCancelError(null);
                  setCancelling(true);
                } },
              ]}
            />
          </>
        )}
      </header>

      <LoadState loading={invoice.loading} error={invoice.error} hasData={Boolean(data)}>
        {data && (
          <div className="bill-page__body">
            <div className="bill-page__paper">
              <PaperView design={data.design} business={data.business} bill={bill} mode="view" maxScale={1.1} />
            </div>

            <aside className="bill-page__side">
              {location.state?.justSaved && !isVoid && (
                <p className="notice notice--success">
                  <CircleCheck size={18} /> Saved as {data.numberLabel}. Now send it.
                </p>
              )}
              {isVoid ? (
                <p className="notice notice--danger">
                  This bill was cancelled{data.voidReason ? `: ${data.voidReason}` : ''}. Its number stays used.
                </p>
              ) : (
                <ShareActions invoice={data} pdf={pdf} onPrint={() => printPaper(printRef.current)} />
              )}
              <dl className="facts">
                <div>
                  <dt>Total</dt>
                  <dd className="facts__big">{formatMoney(data.total, data.currency ?? data.design.settings?.currency)}</dd>
                </div>
                <div>
                  <dt>Customer</dt>
                  <dd>
                    {data.customerId ? <Link to={`/?customerId=${data.customerId}`}>{data.customerName}</Link> : data.customerName || '—'}
                    {data.customerPhone && <span className="muted"> · {data.customerPhone}</span>}
                  </dd>
                </div>
                <div>
                  <dt>Template</dt>
                  <dd>{data.templateName}</dd>
                </div>
                <div>
                  <dt>Saved</dt>
                  <dd>{formatDateTime(data.updatedAt ?? data.createdAt)}</dd>
                </div>
              </dl>
            </aside>
            <PrintArea paperRef={printRef} design={data.design} business={data.business} bill={bill} />
          </div>
        )}
      </LoadState>

      <Sheet
        open={cancelling}
        onClose={() => setCancelling(false)}
        busy={busy}
        title={`Cancel ${data?.numberLabel}?`}
        size="small"
        footer={
          <>
            <button type="button" className="btn btn--secondary" disabled={busy} onClick={() => setCancelling(false)}>
              Keep it
            </button>
            <button type="button" className="btn btn--danger" disabled={busy} onClick={cancelBill}>
              {busy ? 'Cancelling…' : 'Cancel bill'}
            </button>
          </>
        }
      >
        {cancelError && <p className="error-text" role="alert">{cancelError}</p>}
        <p className="muted">The bill stays in your list, marked cancelled, and its number isn&apos;t used again. To fix a mistake, use Edit instead.</p>
        <label className="field">
          <span className="field__label">Reason (optional)</span>
          <input className="input" value={reason} maxLength={255} disabled={busy} onChange={(event) => setReason(event.target.value)} />
        </label>
      </Sheet>
    </div>
  );
}
