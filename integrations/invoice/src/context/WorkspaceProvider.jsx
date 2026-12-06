import { useEffect, useState } from 'react';
import { WorkspaceContext } from './workspace-context';
import { localInvoiceWorkspace } from '../../workspace';

export default function WorkspaceProvider({ children }) {
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let active = true;
    localInvoiceWorkspace.current().then(
      next => { if (active) setUser(next); },
      () => { if (active) setError('Invoice Maker needs permission to save invoices on this device.'); },
    );
    return () => { active = false; };
  }, []);
  if (error) return <p role="alert">{error}</p>;
  if (!user) return <p role="status">Opening Invoice Maker…</p>;
  const setBusiness = business => setUser(current => ({ ...current, business }));
  return <WorkspaceContext.Provider value={{ user, setBusiness }}>{children}</WorkspaceContext.Provider>;
}
