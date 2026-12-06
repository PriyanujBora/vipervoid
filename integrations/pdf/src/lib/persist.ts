import { clear, createStore, get, promisifyRequest } from 'idb-keyval'
import { uid } from '@/lib/ids'
import type { EditorElement, FieldValue, ImageAsset, PageItem, SanitizeOptions } from '@/types'

/**
 * Autosave to IndexedDB. Everything stays on this device. The password of an
 * encrypted PDF is deliberately *not* stored; resuming asks for it again.
 */
const store = createStore('free-pdf-editor', 'session')

export interface SavedMeta {
  fileName: string
  pages: PageItem[]
  elements: Record<string, EditorElement>
  savedAt: number
  /** Clean-up options of the Redact panel (version 3). */
  sanitize?: SanitizeOptions
  /** Filled-in form fields (version 4). */
  formValues?: Record<string, FieldValue>
  /** Inserted PDFs (bytes stored under "doc:<id>"). */
  docs?: { id: string; name: string }[]
  /**
   * 2 = text elements may carry `source` (edited printed lines). Version-1 saves load unchanged:
   * their edited lines are cover-based elements, which still render and export as before.
   * 3 = redaction marks (`kind: 'redact'`) and sanitize options.
   */
  version: 1 | 2 | 3 | 4
}

// Serialize writes within this tab. The stored source ID protects against writes from other tabs.
let queue: Promise<unknown> = Promise.resolve()
let sourceId: string | undefined

export function adoptSavedSource(id: string) {
  sourceId = id
}

function enqueue<T>(write: () => Promise<T>) {
  const run = queue.then(write)
  queue = run.catch(() => {})
  return run
}

/** Atomically replaces the prior saved session. */
export function saveSource(fileName: string, bytes: Uint8Array | Blob) {
  const id = uid('save_')
  sourceId = id
  return enqueue(() => store('readwrite', (db) => {
    db.clear()
    db.put(bytes, 'pdf')
    db.put(fileName, 'fileName')
    db.put(id, 'sourceId')
    return promisifyRequest(db.transaction)
  }))
}

function save(key: string, value: unknown) {
  const id = sourceId
  if (!id) return Promise.resolve()
  return enqueue(() => store('readwrite', (db) => {
    const check = db.get('sourceId')
    check.onsuccess = () => {
      if (check.result === id) db.put(value, key)
    }
    return promisifyRequest(db.transaction)
  }))
}

export function saveState(meta: Omit<SavedMeta, 'savedAt' | 'version'>) {
  return save('meta', { ...meta, savedAt: Date.now(), version: 4 } satisfies SavedMeta)
}

export function saveAssets(assets: Record<string, ImageAsset>) {
  return save('assets', assets)
}

/** An inserted PDF's bytes (kept until the session is discarded). */
export function saveInsertedDoc(id: string, name: string, bytes: Uint8Array) {
  return save('doc:' + id, { name, bytes })
}

export async function loadInsertedDoc(id: string) {
  return get<{ name: string; bytes: Uint8Array }>('doc:' + id, store)
}

export async function loadSaved() {
  await queue
  const saved = await store('readwrite', async (db) => {
    const bytes = db.get('pdf') as IDBRequest<Uint8Array | Blob | undefined>
    const name = db.get('fileName') as IDBRequest<string | undefined>
    const metadata = db.get('meta') as IDBRequest<SavedMeta | undefined>
    const assets = db.get('assets') as IDBRequest<Record<string, ImageAsset> | undefined>
    const marker = db.get('sourceId') as IDBRequest<string | undefined>
    const matchingMeta = () => metadata.result?.fileName === name.result ? metadata.result ?? null : null
    let id: string | undefined
    const docs: Record<string, { name: string; bytes: Uint8Array }> = {}
    marker.onsuccess = () => {
      if (!bytes.result || !name.result) return
      id = marker.result ?? uid('save_')
      if (!marker.result) db.put(id, 'sourceId')
      for (const doc of matchingMeta()?.docs ?? []) {
        const request = db.get('doc:' + doc.id)
        request.onsuccess = () => {
          if (request.result) docs[doc.id] = request.result
        }
      }
    }
    await promisifyRequest(db.transaction)
    if (!bytes.result || !name.result || !id) return null
    return { source: bytes.result, fileName: name.result, meta: matchingMeta(), assets: assets.result ?? {}, id, docs }
  })
  if (!saved) return null
  // Saved as the picked file (a Blob) since Phase 8; older saves hold the bytes.
  const { source, ...meta } = saved
  const blob = source instanceof Blob ? source : undefined
  const bytes = source instanceof Blob ? new Uint8Array(await source.arrayBuffer()) : source
  return { ...meta, bytes, blob }
}

export async function peekSavedName(): Promise<string | null> {
  try {
    await queue
    return (await get<string>('fileName', store)) ?? null
  } catch {
    return null
  }
}

export function clearSaved() {
  sourceId = undefined
  return enqueue(() => clear(store))
}
