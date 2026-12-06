const DB_NAME = 'vipervoid-private-files';
const LEGACY_DB = 'vise-private-files';
const STORE = 'files';
const MAX_FILES = 12;
const MAX_COPY_SIZE = 32 * 1024 * 1024;
let migrated;

function openDb(name) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function tx(db, mode, perform) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    let request;
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
    request = perform(transaction.objectStore(STORE));
  });
}

function deleteDb(name) {
  return new Promise(resolve => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

async function migrateLegacy() {
  if (!migrated) {
    migrated = (async () => {
      try {
        if (indexedDB.databases) {
          const list = await indexedDB.databases();
          if (!list.some(d => d.name === LEGACY_DB)) return;
        }
        const old = await openDb(LEGACY_DB);
        let rows = [];
        try {
          rows = await tx(old, 'readonly', store => store.getAll());
        } finally {
          old.close();
        }
        if (rows.length) {
          const current = await openDb(DB_NAME);
          try {
            const existing = await tx(current, 'readonly', store => store.getAll());
            if (!existing.length) {
              await tx(current, 'readwrite', store => {
                for (const row of rows) {
                  const { id, ...rest } = row;
                  store.add(rest);
                }
              });
            }
          } finally {
            current.close();
          }
        }
        await deleteDb(LEGACY_DB);
      } catch {}
    })();
  }
  return migrated;
}

async function transact(mode, perform) {
  await migrateLegacy();
  const db = await openDb(DB_NAME);
  try {
    return await tx(db, mode, perform);
  } finally {
    db.close();
  }
}

export async function rememberFiles(entries, mode) {
  await transact('readwrite', store => {
    const all = store.getAllKeys();
    all.onsuccess = () => {
      const incoming = entries.slice(-MAX_FILES);
      const overflow = Math.max(0, all.result.length + incoming.length - MAX_FILES);
      for (const id of all.result.slice(0, overflow)) store.delete(id);
      for (const { file, mime, extension } of incoming) {
        store.add({ name: file.name, mime, extension, size: file.size, updated: Date.now(), copy: mode === 'copies' && file.size <= MAX_COPY_SIZE ? file : null });
      }
    };
  });
}

export async function recentFiles() {
  const rows = await transact('readonly', store => store.getAll());
  return rows.reverse().map(({ copy, ...metadata }) => ({ ...metadata, hasCopy: Boolean(copy) }));
}

export async function reopenFile(id) {
  const row = await transact('readonly', store => store.get(id));
  return row?.copy;
}

export const forgetFile = id => transact('readwrite', store => store.delete(id));
export const clearFiles = async () => {
  await transact('readwrite', store => store.clear());
  await deleteDb(LEGACY_DB);
};

export const discardCopies = () => transact('readwrite', store => {
  const visitor = store.openCursor();
  visitor.onsuccess = () => {
    const cursor = visitor.result;
    if (!cursor) return;
    if (cursor.value.copy) cursor.update({ ...cursor.value, copy: null });
    cursor.continue();
  };
});
