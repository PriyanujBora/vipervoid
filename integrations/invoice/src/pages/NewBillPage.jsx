import { Link, Navigate } from 'react-router';
import { Plus } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import LoadState from '../components/LoadState';
import TemplateThumb from '../components/TemplateThumb';
import useApiData from '../hooks/useApiData';
import useWorkspace from '../hooks/useWorkspace';
import api from '../api/api';

// Which template to bill with. With only one there is nothing to choose: straight to the bill.
export default function NewBillPage() {
  const { user } = useWorkspace();
  const templates = useApiData(() => api.get('/templates', { params: { archived: false } }), []);

  if (templates.data?.length === 1) return <Navigate to={`/bills/new/${templates.data[0].id}`} replace />;

  return (
    <AppShell title="New bill">
      <p className="lead">Which kind of bill?</p>
      <LoadState
        loading={templates.loading}
        error={templates.error}
        hasData={Boolean(templates.data)}
        isEmpty={templates.data?.length === 0}
        emptyText={
          <>
            You have no templates yet. <Link to="/templates">Make one</Link>.
          </>
        }
      >
        {templates.data && (
          <div className="card-grid">
            {templates.data.map((template) => (
              <div key={template.id} className="tile tile__preview-link">
                <TemplateThumb design={template.design} business={user.business} />
                <Link className="tile__edit tile__name" to={`/bills/new/${template.id}`}>{template.name}</Link>
                <span className="tile__sub">Next: {template.nextNumberLabel}</span>
              </div>
            ))}
            <Link to="/templates" className="tile tile--add">
              <Plus size={22} />
              <span>New template</span>
            </Link>
          </div>
        )}
      </LoadState>
    </AppShell>
  );
}
