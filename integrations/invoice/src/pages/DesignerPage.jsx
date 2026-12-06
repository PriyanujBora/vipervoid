import { useParams } from 'react-router';
import Designer from '../components/designer/Designer';
import LoadState from '../components/LoadState';
import useApiData from '../hooks/useApiData';
import useWorkspace from '../hooks/useWorkspace';
import api from '../api/api';

// Loads the template, then hands it to the editor, which owns the design from then on.
export default function DesignerPage() {
  const { id } = useParams();
  return <TemplateEditor key={id} id={id} />;
}

function TemplateEditor({ id }) {
  const { user } = useWorkspace();
  const template = useApiData(() => api.get(`/templates/${id}`), [id]);

  if (!template.data) {
    return (
      <div className="editor editor--loading">
        <LoadState loading={template.loading} error={template.error} hasData={false} />
      </div>
    );
  }

  return <Designer key={template.data.id} template={template.data} business={user.business} />;
}
