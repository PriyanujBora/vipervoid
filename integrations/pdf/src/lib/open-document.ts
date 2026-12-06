import { classifyError, cleanupWhenIdle, getPdfDocument, loadPdfJs, PDFJS_ASSET_OPTIONS, type OpenError } from '@/lib/pdf/pdfjs'
import { adoptSavedSource, clearSaved, loadSaved, saveSource, saveState } from '@/lib/persist'
import { uid } from '@/lib/ids'
import { clearHistory, useDoc } from '@/store/document'
import { destroyPdfTask, NO_SANITIZE, useSession, type InsertedDoc } from '@/store/session'
import { useUi } from '@/store/ui'
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist'
import type { EditorElement, FieldValue, ImageAsset, PageItem, Rotation, SanitizeOptions, SourcePageInfo } from '@/types'

export const MAX_FILE_BYTES = 512 * 1024 * 1024

export class OpenFailure extends Error {
  readonly info: OpenError
  constructor(info: OpenError) {
    super(info.kind)
    this.info = info
  }
}

interface OpenOptions {
  password?: string
  /** The picked file: autosaved as a Blob (no extra copy of its bytes in memory). */
  file?: Blob
  /** When resuming an autosaved session. */
  restore?: {
    sourceId: string
    pages: PageItem[] | null
    elements: Record<string, EditorElement>
    assets: Record<string, ImageAsset>
    sanitize?: SanitizeOptions
    formValues?: Record<string, FieldValue>
    docs: Record<string, { name: string; bytes: Uint8Array }>
  }
}

/**
 * Parses a PDF with pdf.js, reads every page's geometry (with progress), and
 * swaps it into the stores. Throws OpenFailure with a classified reason.
 */
let openGeneration = 0
let openingTask: PDFDocumentLoadingTask | undefined
let resetDocumentCaches: (() => void) | undefined

function beginOpen() {
  destroyPdfTask(openingTask)
  openingTask = undefined
  return ++openGeneration
}

export function openDocument(bytes: Uint8Array, fileName: string, opts: OpenOptions = {}) {
  return loadDocument(bytes, fileName, opts, beginOpen())
}

async function loadDocument(bytes: Uint8Array, fileName: string, opts: OpenOptions, generation: number) {
  const current = () => generation === openGeneration
  if (!current()) return
  const session = useSession.getState()
  const prev = session.pdf
  session.set({ status: 'loading', progress: 0 })
  const large = !!opts.file && bytes.length > LARGE_FILE
  // The editor's code loads while pdf.js parses the file (Phase 8: first page sooner).
  void import('@/features/editor/Editor').catch(() => {})
  const docs: Record<string, InsertedDoc> = {}
  let task: PDFDocumentLoadingTask | undefined
  let committed = false

  try {
    const pdfjs = await loadPdfJs()
    if (!current()) return
    // pdf.js transfers the buffer to its worker, so hand it a copy.
    task = openingTask = getPdfDocument(pdfjs, {
      // Large files go to pdf.js without a copy (it takes over the buffer); the app keeps the picked
      // file instead and reads it again when exporting. Small ones are simply copied.
      data: large ? bytes : bytes.slice(),
      password: opts.password,
      ...PDFJS_ASSET_OPTIONS,
      fontExtraProperties: true,
      enableXfa: false,
    })
    const pdf = await task.promise
    if (!current()) return

    // Page sizes: the first batch before the editor opens, the rest in the background (large files
    // open as fast as small ones). Until a page's size is known it borrows the first page's.
    const sourcePages: SourcePageInfo[] = new Array(pdf.numPages)
    const BATCH = 16
    const infoOf = async (n: number) => {
      const page = await pdf.getPage(n)
      const vp = page.getViewport({ scale: 1 })
      return {
        view: page.view as [number, number, number, number],
        rotate: (((page.rotate % 360) + 360) % 360) as Rotation,
        width: vp.width,
        height: vp.height,
      }
    }
    const first = Math.min(pdf.numPages, BATCH)
    const head = await Promise.all(Array.from({ length: first }, (_, i) => infoOf(i + 1)))
    if (!current()) return
    head.forEach((info, i) => (sourcePages[i] = info))
    for (let i = first; i < pdf.numPages; i++) sourcePages[i] = { ...head[0] }
    useSession.getState().set({ progress: first / pdf.numPages })

    const restored = opts.restore
    let pages: PageItem[] =
      restored?.pages?.filter((p) => p.doc || p.blank || (p.srcIndex >= 0 && p.srcIndex < pdf.numPages)) ??
      sourcePages.map((_, i) => ({ id: uid('p_'), srcIndex: i, rotation: 0 as Rotation }))

    if (restored && Object.keys(restored.docs).length) {
      const { openInserted } = await import('@/features/editor/page-actions')
      for (const [id, doc] of Object.entries(restored.docs)) {
        if (!current()) return
        const inserted = await openInserted(doc.name, doc.bytes, current).catch(() => undefined)
        if (inserted) docs[id] = inserted
      }
    }
    pages = pages.filter((p) => !p.doc || (docs[p.doc] && p.srcIndex >= 0 && p.srcIndex < docs[p.doc].sourcePages.length))
    if (!pages.length) pages = sourcePages.map((_, i) => ({ id: uid('p_'), srcIndex: i, rotation: 0 }))

    const [fonts, text, compose, pixels, redact, forms, choice, actions] = await Promise.all([
      import('@/lib/pdf/font-scan'),
      import('@/lib/pdf/text-blocks'),
      import('@/lib/scan/compose'),
      import('@/lib/scan/pixels'),
      import('@/lib/redact/find'),
      import('@/lib/forms'),
      import('@/features/editor/choice'),
      import('@/features/editor/actions'),
    ])
    const encrypted = !!opts.password || (await pdf.getPermissions().catch(() => null)) !== null
    if (!current()) return
    resetDocumentCaches = () => {
      fonts.resetFontScan()
      text.clearTextBlockCache()
      compose.clearScanCaches()
      pixels.clearPixelCache()
      redact.clearSearchCache()
      forms.clearFormCache()
    }
    resetDocumentCaches()
    choice.settle(null)
    actions.finishCurrentEdit()
    // Queue the new source before publishing changes that trigger autosave.
    if (restored) adoptSavedSource(restored.sourceId)
    else void saveSource(fileName, opts.file ?? bytes).catch(() => {})
    const oldDocs = useSession.getState().docs
    useDoc.getState().reset(pages, restored?.elements ?? {}, restored?.formValues ?? {})
    clearHistory()
    useUi.getState().resetDocumentUi(pages[0]?.id ?? null)
    session.set({
      status: 'ready',
      encrypted,
      bookmarks: {},
      progress: 1,
      fileName,
      bytes: large ? null : bytes,
      blob: large ? opts.file! : null,
      password: opts.password ?? '',
      pdf,
      sourcePages,
      docs,
      notRemoved: {},
      compress: null,
      assets: restored?.assets ?? {},
      sanitize: { ...NO_SANITIZE, ...restored?.sanitize },
      form: { fields: 0, calculated: false, flatten: false },
    })
    committed = true
    cleanupWhenIdle(pdf)
    destroyPdfTask(prev?.loadingTask)
    for (const doc of Object.values(oldDocs)) destroyPdfTask(doc.pdf.loadingTask)
    // The rest of the page sizes, then bookmarks and form fields — none of it delays the first page.
    pageInfoReady = (async () => {
      for (let start = first + 1; start <= pdf.numPages; start += BATCH) {
        const end = Math.min(pdf.numPages, start + BATCH - 1)
        const infos = await Promise.all(Array.from({ length: end - start + 1 }, (_, k) => infoOf(start + k)))
        if (useSession.getState().pdf !== pdf) return
        // Only a new array when a size really differs from the stand-in (avoids re-laying out).
        const changed = infos.some((inf, k) => {
          const cur = sourcePages[start - 1 + k]
          return cur.width !== inf.width || cur.height !== inf.height || cur.rotate !== inf.rotate || cur.view.some((v, j) => v !== inf.view[j])
        })
        infos.forEach((inf, k) => (sourcePages[start - 1 + k] = inf))
        if (changed) useSession.getState().set({ sourcePages: sourcePages.slice() })
      }
    })().catch(() => {})
    void (async () => {
      const [bookmarks, form] = await Promise.all([bookmarksByPage(pdf).catch(() => ({})), formInfo(pdf).catch(() => ({ fields: 0, calculated: false }))])
      if (useSession.getState().pdf !== pdf) return
      useSession.getState().set({ bookmarks, form: { ...useSession.getState().form, ...form } })
    })()
  } catch (err) {
    if (!current()) return
    session.set({ status: prev ? 'ready' : 'empty', progress: prev ? 1 : 0 })
    if (err instanceof OpenFailure) throw err
    throw new OpenFailure(classifyError(err))
  } finally {
    if (openingTask === task && task) openingTask = undefined
    if (!committed) {
      destroyPdfTask(task)
      for (const doc of Object.values(docs)) destroyPdfTask(doc.pdf.loadingTask)
    }
  }
}

/** Above this, the opened file isn't kept in memory (see openDocument). */
const LARGE_FILE = 32 * 2 ** 20

/** Resolves when every page's size is known (exports wait for it). */
export let pageInfoReady: Promise<void> = Promise.resolve()

/** Bookmark titles per page they point to (pdf.js outline + destinations). */
async function bookmarksByPage(pdf: Awaited<ReturnType<Awaited<ReturnType<typeof loadPdfJs>>['getDocument']>['promise']>) {
  const out: Record<number, string[]> = {}
  const outline = await pdf.getOutline()
  const walk = async (items: typeof outline | null) => {
    for (const it of items ?? []) {
      try {
        const dest = typeof it.dest === 'string' ? await pdf.getDestination(it.dest) : it.dest
        const ref = Array.isArray(dest) ? dest[0] : null
        if (ref && typeof ref === 'object') {
          const i = await pdf.getPageIndex(ref as { num: number; gen: number })
          ;(out[i] ??= []).push(it.title)
        }
      } catch {
        /* unresolvable destination */
      }
      await walk(it.items)
    }
  }
  await walk(outline)
  return out
}

/** How many form fields the file has, and whether scripts calculate some of them. */
async function formInfo(pdf: PDFDocumentProxy) {
  // pdf.js 6 returns a Map (older versions a plain object).
  const raw = ((await pdf.getFieldObjects()) ?? {}) as unknown
  const fields: [string, { actions?: Record<string, unknown> }[]][] = raw instanceof Map ? [...raw] : Object.entries(raw as object)
  const calcIds = ((await (pdf as unknown as { getCalculationOrderIds?: () => Promise<string[] | null> }).getCalculationOrderIds?.()) ?? []) as string[]
  const calculated = calcIds.length > 0 || fields.some(([, ws]) => ws.some((w) => !!w.actions?.Calculate))
  return { fields: fields.length, calculated }
}

export function openFile(file: File, password?: string) {
  return openFileFrom(() => file, password)
}

/** Claims the open before an installed app's file handle or local file is read. */
export async function openFileFrom(readFile: () => File | Promise<File>, password?: string) {
  const generation = beginOpen()
  try {
    const file = await readFile()
    if (generation !== openGeneration) return
    if (file.size > MAX_FILE_BYTES) {
      throw new OpenFailure({
        kind: 'invalid',
        message: 'That file is larger than 512 MB, which is too big to edit in the browser.',
      })
    }
    const bytes = new Uint8Array(await file.arrayBuffer())
    return await loadDocument(bytes, file.name, { password, file }, generation)
  } catch (error) {
    if (generation !== openGeneration) return
    if (error instanceof OpenFailure) throw error
    throw new OpenFailure({ kind: 'invalid', message: 'The PDF file could not be read. Try opening it again.' })
  } finally {
    restoreOpenStatus(generation)
  }
}

export async function resumeSaved(password?: string) {
  const generation = beginOpen()
  try {
    const saved = await loadSaved()
    if (generation !== openGeneration) return
    if (!saved) throw new OpenFailure({ kind: 'invalid', message: 'The saved session could not be found.' })
    return await loadDocument(saved.bytes, saved.fileName, {
      password,
      file: saved.blob,
      restore: {
        sourceId: saved.id,
        pages: saved.meta?.pages ?? null,
        elements: saved.meta?.elements ?? {},
        assets: saved.assets,
        sanitize: saved.meta?.sanitize,
        formValues: saved.meta?.formValues,
        docs: saved.docs,
      },
    }, generation)
  } finally {
    restoreOpenStatus(generation)
  }
}

function restoreOpenStatus(generation: number) {
  const s = useSession.getState()
  if (generation === openGeneration && s.status === 'loading')
    s.set({ status: s.pdf ? 'ready' : 'empty', progress: s.pdf ? 1 : 0 })
}

/** Back to the landing page. The autosave is kept so it can be resumed. */
export async function closeDocument() {
  const generation = beginOpen()
  const [{ finishCurrentEdit }, { settle }] = await Promise.all([import('@/features/editor/actions'), import('@/features/editor/choice')])
  if (generation !== openGeneration) return
  finishCurrentEdit()
  settle(null)
  const { pages, elements, formValues } = useDoc.getState()
  const { fileName, pdf, sanitize, docs } = useSession.getState()
  const saved = pdf ? saveState({ fileName, pages, elements, sanitize, formValues, docs: Object.entries(docs).map(([id, d]) => ({ id, name: d.name })) }).catch(() => {}) : undefined
  useSession.getState().close()
  resetDocumentCaches?.()
  pageInfoReady = Promise.resolve()
  useUi.getState().resetDocumentUi()
  useDoc.getState().reset([], {})
  clearHistory()
  await saved
}

export const discardSaved = () => clearSaved().catch(() => {})
