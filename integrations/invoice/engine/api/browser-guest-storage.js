const DATABASE = 'vipervoid-invoice';
const LEGACY_DATABASE = 'jellykit-invoice';
const STORE = 'workspace';
export const GUEST_WORKSPACE_SIGNAL = 'vipervoid.invoice.changed';
const LEGACY_WORKSPACE_SIGNAL = 'jellykit.invoice.changed';
const LEGACY_KEY = 'jellykit.invoice.workspace.v1';

function readLegacyDatabase(indexedDB, key) {
  if (!indexedDB?.open) return Promise.resolve(null);
  return new Promise((resolve) => {
    let missing = false;
    let req;
    try {
      req = indexedDB.open(LEGACY_DATABASE);
    } catch {
      resolve(null);
      return;
    }
    req.onupgradeneeded = () => {
      missing = true;
      req.transaction?.abort();
    };
    req.onerror = () => resolve(null);
    req.onsuccess = () => {
      if (missing) {
        req.result.close();
        resolve(null);
        return;
      }
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.close();
        resolve({ foundDb: true, raw: undefined });
        return;
      }
      const tx = db.transaction(STORE, 'readonly');
      const store = tx.objectStore(STORE);
      const getLegacy = store.get(LEGACY_KEY);
      const getSame = key !== LEGACY_KEY ? store.get(key) : null;
      let raw;
      tx.oncomplete = () => {
        raw = getLegacy.result?.raw ?? getSame?.result?.raw;
        db.close();
        resolve({ foundDb: true, raw });
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        resolve({ foundDb: true, raw: undefined });
      };
    };
  });
}

function deleteLegacyDatabase(indexedDB) {
  if (!indexedDB?.deleteDatabase) return Promise.resolve();
  return new Promise((resolve) => {
    try {
      const req = indexedDB.deleteDatabase(LEGACY_DATABASE);
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });
}

// IndexedDB queues read/write transactions on the same store across windows.
// Legacy IndexedDB and localStorage values migrate once when the new record is absent.
export function browserGuestStorage({ indexedDB, localStorage, locks }) {
  let opening;
  let legacyChecked = false;
  const connection = () => {
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          opening = null;
        };
        resolve(db);
      };
    }).catch((error) => {
      opening = null;
      throw error;
    });
    return opening;
  };

  const atomic = async (key, update) => {
    let legacyDbSnapshot = null;
    if (!legacyChecked) {
      legacyChecked = true;
      legacyDbSnapshot = await readLegacyDatabase(indexedDB, key);
    }
    const db = await connection();
    const out = await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      const request = store.get(key);
      let result;
      let imported;
      let importedFrom;
      let failure;
      request.onsuccess = () => {
        try {
          const record = request.result;
          if (record === undefined) {
            if (legacyDbSnapshot?.raw != null) {
              imported = legacyDbSnapshot.raw;
              importedFrom = 'idb';
            } else {
              const curLs = localStorage.getItem(key);
              const oldLs = localStorage.getItem(LEGACY_KEY);
              if (curLs != null) {
                imported = curLs;
                importedFrom = key;
              } else if (oldLs != null) {
                imported = oldLs;
                importedFrom = LEGACY_KEY;
              }
            }
          }
          const raw = record === undefined ? imported : record.raw;
          result = update(raw);
          if (record === undefined || result.raw !== raw) store.put({ raw: result.raw }, key);
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
      transaction.onabort = () => reject(failure ?? transaction.error ?? Error('Guest storage was interrupted.'));
      transaction.oncomplete = () => {
        try {
          if (importedFrom && importedFrom !== 'idb' && localStorage.getItem(importedFrom) === imported) {
            localStorage.removeItem(importedFrom);
          }
          if (localStorage.getItem(LEGACY_KEY) != null) localStorage.removeItem(LEGACY_KEY);
          if (localStorage.getItem(LEGACY_WORKSPACE_SIGNAL) != null) localStorage.removeItem(LEGACY_WORKSPACE_SIGNAL);
        } catch {
          // A browser can deny cleanup after the migration has committed.
        }
        try {
          if (result.workspaceChanged) localStorage.setItem(GUEST_WORKSPACE_SIGNAL, Date.now() + '-' + Math.random());
        } catch {
          // The durable workspace transaction has already committed.
        }
        resolve(result.value);
      };
    });
    if (legacyDbSnapshot?.foundDb) await deleteLegacyDatabase(indexedDB);
    return out;
  };
  // An older open version still uses a Web Lock while reading the migration source.
  // All updated tabs coordinate through IndexedDB regardless of Web Lock support.
  return (key, update) => locks
    ? locks.request('vipervoid.invoice', () => atomic(key, update))
    : atomic(key, update);
}
