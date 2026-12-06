import { browserGuestStorage } from './engine/api/browser-guest-storage.js';
import { localRequestInDb } from './engine/api/local-billing.js';
import { STARTERS } from './src/utils/starters.js';

const key = 'vipervoid.invoice.workspace.v1';
let storage;
function localStorageAccess() {
  return {
    getItem(name) { try { return globalThis.localStorage.getItem(name); } catch { return null; } },
    setItem(name, value) { globalThis.localStorage.setItem(name, value); },
    removeItem(name) { globalThis.localStorage.removeItem(name); },
  };
}
function transaction(change) {
  storage ??= browserGuestStorage({ indexedDB: globalThis.indexedDB, localStorage: localStorageAccess(), locks: globalThis.navigator?.locks });
  return storage(key, change);
}
function emptyWorkspace() {
  const starter = STARTERS.find(item => item.id === 'invoice');
  const timestamp = new Date().toISOString();
  return {
    workspace: crypto.randomUUID(),
    user: { business: { name: '' } },
    templates: [{ id: 1, name: starter.name, design: starter.design(), numberPrefix: starter.prefix,
      numberPadding: 4, nextNumber: 1, isArchived: false, createdAt: timestamp, updatedAt: timestamp }],
    customers: [], invoices: [], savedItems: [],
    nextId: { template: 2, customer: 1, invoice: 1, savedItem: 1 },
  };
}
function readOrUpdate(action) {
  return transaction(raw => {
    const db = raw ? JSON.parse(raw) : emptyWorkspace();
    let dirty = !raw;
    const value = action(db, () => { dirty = true; });
    return { value, raw: dirty ? JSON.stringify(db) : raw, workspaceChanged: !raw };
  });
}
export const localInvoiceWorkspace = {
  current: () => readOrUpdate(db => db.user),
  request: (method, path, body, params) => readOrUpdate((db, persist) => localRequestInDb(db, persist, method, path, body, params)),
};
export async function clearInvoiceWorkspace() {
  await transaction(() => ({ value: undefined, raw: null, workspaceChanged: true }));
  try {
    await new Promise((resolve) => {
      const req = globalThis.indexedDB?.deleteDatabase?.('jellykit-invoice');
      if (!req) { resolve(); return; }
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    });
  } catch {}
  try {
    for (const name of [
      'vipervoid.invoice.workspace.v1',
      'jellykit.invoice.workspace.v1',
      'vipervoid.invoice.changed',
      'jellykit.invoice.changed',
      'vipervoid.invoice.theme',
      'jellykit.invoice.theme',
    ]) localStorage.removeItem(name);
  } catch {}
}
