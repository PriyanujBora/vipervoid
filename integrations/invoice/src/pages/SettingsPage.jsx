import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { Trash2 } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import BusinessForm, { businessPayload, emptyBusiness } from '../components/BusinessForm';
import LoadState from '../components/LoadState';
import ThemeSwitch from '../components/ui/ThemeSwitch';
import useApiData from '../hooks/useApiData';
import useWorkspace from '../hooks/useWorkspace';
import useTheme from '../hooks/useTheme';
import useToast from '../hooks/useToast';
import api from '../api/api';
import { fileToImageDataUrl } from '../utils/image';
import { formatAmount } from '../components/paper/styles';
import { toHost } from '../bridge';

export default function SettingsPage() {
  const { user, setBusiness } = useWorkspace();
  const { mode: themeMode, resolvedTheme } = useTheme();
  const location = useLocation();
  const toast = useToast();
  const [business, setDraft] = useState({ ...emptyBusiness, ...user.business });
  const [saving, setSaving] = useState(false);
  const items = useApiData(() => api.get('/saved-items'), []);
  const appearanceNote = themeMode === 'system' ? 'Following your device: ' + resolvedTheme + '.' : 'Using the ' + themeMode + ' appearance.';

  useEffect(() => {
    const logo = location.state?.logo;
    if (!logo) return undefined;
    let active = true;
    fileToImageDataUrl(logo).then(({ src }) => {
      if (active) setDraft(current => ({ ...current, logo: src }));
    }).catch(error => {
      if (!active) return;
      toast(error.message, { tone: 'error' });
      toHost('error', { message: error.message });
    });
    return () => { active = false; };
  }, [location.key, location.state, toast]);

  const save = async (event) => {
    event.preventDefault();
    if (!business.name.trim()) return toast('Your business needs a name', { tone: 'error' });
    setSaving(true);
    try {
      setBusiness(await api.put('/business', businessPayload(business)));
      toast('Saved. New bills will show these details.');
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const forget = async (item) => {
    try {
      await api.delete(`/saved-items/${item.id}`);
      items.setData((list) => list?.filter((other) => other.id !== item.id) ?? null);
    } catch (err) {
      toast(err.message, { tone: 'error' });
    }
  };

  return (
    <AppShell title="Settings" narrow>
      <form className="panel" onSubmit={save}>
        <div className="panel__head">
          <h2>Your business</h2>
          <p className="muted">Printed on your templates. Bills already made keep the details they had.</p>
        </div>
        <BusinessForm value={business} onChange={setDraft} compact={false} />
        <div className="panel__foot">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>

      <section className="panel">
        <div className="panel__head">
          <h2>Appearance</h2>
          <p className="muted">Choose how Invoice Maker looks on this device. System follows your device setting.</p>
        </div>
        <ThemeSwitch />
        <p className="muted appearance-note">{appearanceNote}</p>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2>Remembered items</h2>
          <p className="muted">Suggested while you type an item, with the last rate. Remove ones you no longer sell.</p>
        </div>
        <LoadState loading={items.loading} error={items.error} hasData={Boolean(items.data)} isEmpty={items.data?.length === 0} emptyText="Items you bill appear here.">
          {items.data && (
            <ul className="mini-list">
              {items.data.map((item) => (
                <li key={item.id}>
                  <span>{item.description}</span>
                  <span className="muted">{formatAmount(item.rate)}</span>
                  <button type="button" className="icon-button" aria-label={`Forget ${item.description}`} onClick={() => forget(item)}>
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </LoadState>
      </section>

    </AppShell>
  );
}
