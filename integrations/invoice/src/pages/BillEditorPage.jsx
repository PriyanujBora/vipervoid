import { Link, useLocation, useParams } from 'react-router';
import BillEditor from '../components/bill/BillEditor';
import LoadState from '../components/LoadState';
import useApiData from '../hooks/useApiData';
import useWorkspace from '../hooks/useWorkspace';
import api from '../api/api';
import { rowsForEditing } from '../utils/bill-rows';
import { initialBillValues } from '../utils/design';

// What a bill being edited (or copied) starts from: its saved values, as the form holds them.
// A copy gets today's date instead of the old one.
const editableValues = (design, values, { freshDate }) => {
  const start = initialBillValues(design);
  for (const element of design.elements) {
    if (!(element.id in values)) continue;
    if (element.type === 'items') start[element.id] = rowsForEditing(values[element.id]);
    else if (element.type === 'totals') {
      if (element.discount) start[element.id] = { discount: values[element.id]?.discount || '' };
    } else if (element.type === 'blank' && element.role !== 'billNumber' && element.kind !== 'calc' && !(freshDate && element.role === 'billDate')) {
      start[element.id] = values[element.id] ?? '';
    } else if (element.type === 'image' && element.source === 'business.signature') {
      start[element.id] = values[element.id] ?? '';
    }
  }
  return start;
};

// /bills/new/:templateId — a new bill (location.state.copyFrom: start from another bill's values)
// /bills/:id/edit — fixing a saved bill
export default function BillEditorPage() {
  const { templateId, id } = useParams();
  return <InvoiceEditor key={id ? `invoice-${id}` : `template-${templateId}`} id={id} templateId={templateId} />;
}

function InvoiceEditor({ templateId, id }) {
  const location = useLocation();
  const { user } = useWorkspace();
  const source = useApiData(() => (id ? api.get(`/invoices/${id}`) : api.get(`/templates/${templateId}`)), [id, templateId]);
  const customers = useApiData(() => api.get('/customers', { params: { active: true } }), []);
  const savedItems = useApiData(() => api.get('/saved-items'), []);
  const ready = source.data && customers.data && savedItems.data;

  if (!ready) {
    return (
      <div className="editor editor--loading">
        <LoadState loading error={source.error ?? customers.error ?? savedItems.error} hasData={false} />
      </div>
    );
  }

  const shared = { customers: customers.data, savedItems: savedItems.data };

  if (id) {
    const invoice = source.data;
    if (invoice.status === 'void') {
      return (
        <div className="editor editor--loading">
          <p className="empty">
            {invoice.numberLabel} is cancelled, so it can&apos;t be changed. <Link to={`/bills/${invoice.id}`}>Back to the bill</Link>
          </p>
        </div>
      );
    }
    return (
      <BillEditor
        key={invoice.id}
        {...shared}
        design={invoice.design}
        business={invoice.business}
        numberLabel={invoice.numberLabel}
        initial={editableValues(invoice.design, invoice.values, { freshDate: false })}
        templateId={invoice.templateId}
        invoiceId={invoice.id}
        issueDate={invoice.issueDate}
        title={`Edit ${invoice.numberLabel}`}
        subtitle={invoice.templateName}
      />
    );
  }

  const template = source.data;
  if (template.isArchived) {
    return (
      <div className="editor editor--loading">
        <p className="empty">
          {template.name} is archived. Restore it on the <Link to="/templates">Templates</Link> page to bill with it.
        </p>
      </div>
    );
  }
  const copyFrom = location.state?.copyFrom;
  return (
    <BillEditor
      key={template.id}
      {...shared}
      design={template.design}
      business={user.business}
      numberLabel={template.nextNumberLabel}
      initial={copyFrom ? editableValues(template.design, copyFrom, { freshDate: true }) : initialBillValues(template.design)}
      templateId={template.id}
      title="New bill"
      subtitle={`${template.name} · ${template.nextNumberLabel}`}
    />
  );
}
