const stores = [
  ['free-pdf-editor', 'session'],
  ['free-pdf-editor-signatures', 'signatures'],
]

function clearStore(name, store) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name)
    let missing = false
    request.onupgradeneeded = () => {
      // Opening an absent database would otherwise create a new, unused database.
      missing = true
      request.transaction.abort()
    }
    request.onerror = () => {
      if (missing) resolve()
      else reject(request.error)
    }
    request.onsuccess = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(store)) {
        database.close()
        resolve()
        return
      }
      const transaction = database.transaction(store, 'readwrite')
      transaction.objectStore(store).clear()
      transaction.oncomplete = () => { database.close(); resolve() }
      transaction.onabort = () => { database.close(); reject(transaction.error || new Error('PDF editor storage could not be cleared.')) }
    }
  })
}

export async function clearPdfEditorStorage() {
  localStorage.removeItem('vipervoid:pdf-editor-theme')
  localStorage.removeItem('vise:pdf-editor-theme')
  localStorage.removeItem('jellykit:pdf-editor-theme')
  if ('indexedDB' in globalThis) await Promise.all(stores.map(([name, store]) => clearStore(name, store)))
}

