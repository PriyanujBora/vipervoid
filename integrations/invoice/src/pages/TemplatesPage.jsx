import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Archive, ArchiveRestore, Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import LoadState from '../components/LoadState';
import Menu from '../components/ui/Menu';
import Segmented from '../components/Segmented';
import Sheet from '../components/ui/Sheet';
import TemplateThumb from '../components/TemplateThumb';
import useApiData from '../hooks/useApiData';
import useWorkspace from '../hooks/useWorkspace';
import useToast from '../hooks/useToast';
import api from '../api/api';
import { STARTERS } from '../utils/starters';

const VIEW_OPTIONS = [
  { value: 'active', label: 'In use' },
  { value: 'archived', label: 'Archived' },
];

// The bill layouts. Each opens in the template editor; "Use" starts a bill from it.
export default function TemplatesPage() {
  const { user } = useWorkspace();
  const navigate = useNavigate();
  const toast = useToast();
  const [view, setView] = useState('active');
  const templates = useApiData(() => api.get('/templates', { params: { archived: view === 'archived' } }), [], view);
  const allTemplates = useApiData(() => api.get('/templates'), []);
  const [params, setParams] = useSearchParams();
  const currentSearch = useRef(params.toString());
  currentSearch.current = params.toString();
  const requestedStarter = STARTERS.find((starter) => starter.id === params.get('starter'));
  const [creating, setCreating] = useState(Boolean(requestedStarter));
  const [starterId, setStarterId] = useState(requestedStarter?.id ?? STARTERS[0].id);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState(null);
  const [busy, setBusy] = useState(false);
  const nameInputRef = useRef(null);
  const mutation = useRef(null);
  const mounted = useRef(false);
  const [pendingStarter, setPendingStarter] = useState(requestedStarter?.id);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  if (requestedStarter?.id !== pendingStarter) {
    setPendingStarter(requestedStarter?.id);
    setCreating(Boolean(requestedStarter));
    if (requestedStarter) {
      setStarterId(requestedStarter.id);
      setName('');
      setNameError(null);
    }
  }
  useEffect(() => {
    if (creating) nameInputRef.current?.focus();
  }, [creating]);
  // Drawn once for the thumbnails, not on every keystroke in the name box.
  const starterDesigns = useMemo(() => Object.fromEntries(STARTERS.map((starter) => [starter.id, starter.design()])), []);

  const existingNames = useMemo(
    () => new Set((allTemplates.data ?? templates.data ?? []).map((item) => item.name.trim().toLowerCase())),
    [allTemplates.data, templates.data]
  );

  const closeCreate = () => {
    if (mutation.current) return;
    setCreating(false);
    if (requestedStarter) {
      const nextParams = new URLSearchParams(params);
      nextParams.delete('starter');
      setParams(nextParams, { replace: true });
    }
  };

  const openCreate = () => {
    setName('');
    setNameError(null);
    setCreating(true);
  };

  const run = async (action, done) => {
    try {
      await action();
      if (done) toast(done);
      templates.reload();
      allTemplates.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    }
  };

  const create = async () => {
    if (mutation.current) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Please give your template a name first (for example: “Shop Rent” or “Main Counter Bill”).');
      nameInputRef.current?.focus();
      return;
    }
    if (existingNames.has(trimmed.toLowerCase())) {
      setNameError(`You already have a template called “${trimmed}”. Please give this one a unique name.`);
      nameInputRef.current?.focus();
      return;
    }

    const starter = STARTERS.find((candidate) => candidate.id === starterId);
    const initialSearch = currentSearch.current;
    mutation.current = true;
    setBusy(true);
    setNameError(null);
    try {
      const template = await api.post('/templates', { name: trimmed, design: starter.design(), numberPrefix: starter.prefix });
      if (!mounted.current) return;
      if (currentSearch.current === initialSearch) navigate(`/templates/${template.id}/edit`);
      else { templates.reload(); allTemplates.reload(); }
    } catch (err) {
      if (mounted.current && currentSearch.current === initialSearch) setNameError(err.message);
    } finally {
      mutation.current = null;
      if (mounted.current) setBusy(false);
    }
  };

  return (
    <AppShell
      title="Templates"
      actions={
        <button type="button" className="btn btn--primary" onClick={openCreate}>
          <Plus size={18} /> New template
        </button>
      }
    >
      <Segmented options={VIEW_OPTIONS} value={view} onChange={setView} label="Show" />

      <LoadState
        loading={templates.loading}
        error={templates.error}
        hasData={Boolean(templates.data)}
        isEmpty={templates.data?.length === 0}
        emptyText={view === 'active' ? 'No templates yet. Make one to start billing.' : 'Nothing archived.'}
      >
        {templates.data && (
          <div className="card-grid">
            {templates.data.map((template) => (
              <div key={template.id} className="tile tile--template">
                <div className="tile__preview-link">
                  <TemplateThumb design={template.design} business={user.business} />
                  <Link className="tile__edit tile__name" to={`/templates/${template.id}/edit`} aria-label={`Edit ${template.name}`}>
                    {template.name}
                  </Link>
                </div>
                <div className="tile__footer">
                  <div className="tile__text">
                    <span className="tile__sub">
                      {template.invoiceCount} bill{template.invoiceCount === 1 ? '' : 's'} · next {template.nextNumberLabel}
                    </span>
                  </div>
                  <Menu
                    items={[
                      { label: 'Edit design', icon: Pencil, onClick: () => navigate(`/templates/${template.id}/edit`) },
                      {
                        label: 'Duplicate',
                        icon: Copy,
                        onClick: () => run(() => api.post(`/templates/${template.id}/duplicate`), 'Template duplicated'),
                      },
                      {
                        label: template.isArchived ? 'Restore' : 'Archive',
                        icon: template.isArchived ? ArchiveRestore : Archive,
                        onClick: () =>
                          run(() => api.patch(`/templates/${template.id}`, { isArchived: !template.isArchived }), template.isArchived ? 'Restored' : 'Archived'),
                      },
                      {
                        label: 'Delete',
                        icon: Trash2,
                        danger: true,
                        hidden: template.invoiceCount > 0,
                        onClick: () => window.confirm(`Delete ${template.name}?`) && run(() => api.delete(`/templates/${template.id}`), 'Template deleted'),
                      },
                    ]}
                  />
                </div>
                {!template.isArchived && (
                  <Link to={`/bills/new/${template.id}`} className="btn btn--secondary btn--block btn--sm">
                    New bill
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </LoadState>

      <Sheet
        open={creating}
        onClose={closeCreate}
        title="New bill template"
        size="large"
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn--secondary" disabled={busy} onClick={closeCreate}>
              Cancel
            </button>
            <button type="button" className="btn btn--primary" disabled={busy} onClick={create}>
              {busy ? 'Creating…' : 'Create & edit'}
            </button>
          </>
        }
      >
        <div className="template-create-name">
          <label className="field" htmlFor="new-template-name">
            <span className="field__label">1. Give your template a unique name</span>
            <input
              id="new-template-name"
              ref={nameInputRef}
              className={`input${nameError ? ' has-error' : ''}`}
              placeholder="e.g. Shop Rent, Flat 2B Rent, Main Counter Bill…"
              value={name}
              disabled={busy}
              maxLength={100}
              onChange={(event) => {
                setName(event.target.value);
                if (nameError) setNameError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  create();
                }
              }}
            />
          </label>
          {nameError ? (
            <p className="error-text" role="alert">
              {nameError}
            </p>
          ) : (
            <p className="prop__hint">Each of your templates has its own unique name and bill numbering.</p>
          )}
        </div>

        <div className="template-create-starters">
          <span className="field__label">2. Pick a starting layout style</span>
          <p className="muted">These are starting designs — you can reuse any layout as many times as you like under different names.</p>
          <div className="card-grid card-grid--starters" role="radiogroup" aria-label="Start from">
            {STARTERS.map((starter, index) => (
              <button
                key={starter.id}
                type="button"
                role="radio"
                aria-checked={starterId === starter.id}
                tabIndex={starterId === starter.id ? 0 : -1}
                disabled={busy}
                className={`tile tile--choice${starterId === starter.id ? ' is-selected' : ''}`}
                onClick={() => setStarterId(starter.id)}
                onKeyDown={(event) => {
                  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
                  event.preventDefault();
                  const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
                  const next = (index + step + STARTERS.length) % STARTERS.length;
                  setStarterId(STARTERS[next].id);
                  event.currentTarget.parentNode.children[next]?.focus();
                }}
              >
                <TemplateThumb design={starterDesigns[starter.id]} business={user.business} />
                <span className="tile__name">{starter.name}</span>
                <span className="tile__sub">{starter.hint}</span>
              </button>
            ))}
          </div>
        </div>
      </Sheet>
    </AppShell>
  );
}
