import { toast } from 'sonner'
import { uid } from '@/lib/ids'
import { sourceOf } from '@/lib/page-source'
import { cleanupWhenIdle, getPdfDocument, loadPdfJs, PDFJS_ASSET_OPTIONS } from '@/lib/pdf/pdfjs'
import { saveInsertedDoc } from '@/lib/persist'
import { useDoc } from '@/store/document'
import { destroyPdfTask, useSession, type InsertedDoc } from '@/store/session'
import { useUi } from '@/store/ui'
import type { EditorElement, PageItem, Rotation, SourcePageInfo } from '@/types'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { downloadPdf } from './actions'

/** Index after which new pages go: after the page in view. */
function insertionIndex(pageId = useUi.getState().currentPageId) {
  const { pages } = useDoc.getState()
  const i = pages.findIndex((p) => p.id === pageId)
  return i < 0 ? pages.length : i + 1
}

async function readPageInfos(pdf: PDFDocumentProxy, current: () => boolean) {
  const out: SourcePageInfo[] = []
  for (let n = 1; n <= pdf.numPages; n++) {
    if (!current()) return
    const p = await pdf.getPage(n)
    const vp = p.getViewport({ scale: 1 })
    out.push({ view: p.view as [number, number, number, number], rotate: (((p.rotate % 360) + 360) % 360) as Rotation, width: vp.width, height: vp.height })
  }
  return out
}

/** Opens a PDF with pdf.js as an inserted document (no password support: say so). */
export async function openInserted(name: string, bytes: Uint8Array, current: () => boolean): Promise<InsertedDoc | undefined> {
  const pdfjs = await loadPdfJs()
  if (!current()) return
  const task = getPdfDocument(pdfjs, { data: bytes.slice(), ...PDFJS_ASSET_OPTIONS, fontExtraProperties: true, enableXfa: false })
  let opened = false
  try {
    const pdf = await task.promise
    if (!current()) return
    const sourcePages = await readPageInfos(pdf, current)
    if (!sourcePages || !current()) return
    cleanupWhenIdle(pdf)
    opened = true
    return { name, bytes, pdf, sourcePages }
  } finally {
    if (!opened) destroyPdfTask(task)
  }
}

export async function insertPdf(file: File) {
  const pdf = useSession.getState().pdf
  if (!pdf) return
  const anchor = useUi.getState().currentPageId
  const current = () => useSession.getState().pdf === pdf
  const id = uid('d_')
  const t = toast.loading(`Adding ${file.name}…`)
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (!current()) return
    const doc = await openInserted(file.name, bytes, current)
    if (!doc || !current()) {
      destroyPdfTask(doc?.pdf.loadingTask)
      return
    }
    useSession.setState((s) => ({ docs: { ...s.docs, [id]: doc } }))
    void saveInsertedDoc(id, file.name, bytes).catch(() => {})
    const items: PageItem[] = doc.sourcePages.map((_, i) => ({ id: uid('p_'), srcIndex: i, rotation: 0, doc: id }))
    useDoc.getState().insertPages(insertionIndex(anchor), items)
    toast.success(`Added ${items.length} ${items.length === 1 ? 'page' : 'pages'} from ${file.name}`, { id: t })
  } catch (err) {
    if (!current()) return
    const msg = String((err as Error)?.name ?? err)
    toast.error(/Password/i.test(msg) ? 'That PDF is password-protected' : 'Couldn’t add that PDF', {
      id: t,
      description: /Password/i.test(msg) ? 'Open it on its own, remove the protection, then add it here.' : 'It may be damaged or not a PDF.',
    })
  } finally {
    if (!current()) toast.dismiss(t)
  }
}

let picker: HTMLInputElement | null = null
let pdfPickerOwner: PDFDocumentProxy | null = null
export function pickPdfToInsert() {
  if (!picker) {
    picker = document.createElement('input')
    picker.type = 'file'
    picker.accept = 'application/pdf,.pdf'
    picker.onchange = () => {
      const f = picker!.files?.[0]
      if (f && pdfPickerOwner === useSession.getState().pdf) void insertPdf(f)
      pdfPickerOwner = null
      picker!.value = ''
    }
    picker.oncancel = () => { pdfPickerOwner = null }
  }
  pdfPickerOwner = useSession.getState().pdf
  picker.click()
}

/** A blank page the size of the page in view. */
export function addBlankPage() {
  const { pages } = useDoc.getState()
  const cur = pages.find((p) => p.id === useUi.getState().currentPageId) ?? pages[0]
  const info = cur ? sourceOf(cur).info : { width: 595, height: 842 }
  const item: PageItem = { id: uid('p_'), srcIndex: -1, rotation: 0, blank: { width: Math.round(info.width * 100) / 100, height: Math.round(info.height * 100) / 100 } }
  useDoc.getState().insertPages(insertionIndex(), [item])
}

/** Duplicate a page as it is now: same source page, rotation and everything added on it. */
export function duplicatePage(pageId: string) {
  const d = useDoc.getState()
  const i = d.pages.findIndex((p) => p.id === pageId)
  if (i < 0) return
  const copy: PageItem = { ...d.pages[i], id: uid('p_') }
  const els: EditorElement[] = Object.values(d.elements)
    .filter((e) => e.pageId === pageId)
    .map((e) => ({ ...e, id: uid(e.id.slice(0, 2)), pageId: copy.id }) as EditorElement)
  d.insertPages(i + 1, [copy], els)
}

/** "1-3, 5, 8-" → page indices (0-based) of the current order; null when invalid. */
export function parseRanges(s: string, n: number): number[] | null {
  const out: number[] = []
  for (const part of s.split(/[,;]/).map((x) => x.trim()).filter(Boolean)) {
    const m = /^(\d*)\s*(?:-\s*(\d*))?$/.exec(part)
    if (!m) return null
    const a = m[1] ? +m[1] : 1
    const b = part.includes('-') ? (m[2] ? +m[2] : n) : a
    if (a < 1 || b > n || a > b) return null
    for (let k = a; k <= b; k++) out.push(k - 1)
  }
  return out.length ? out : null
}

/** Downloads the chosen pages (with their edits) as a new PDF. */
export async function extractPages(indices: number[], label: string) {
  const pages = useDoc.getState().pages
  const selected = indices.map((i) => pages[i])
  if (selected.length && selected.every(Boolean)) await downloadPdf([{ pages: selected, label }])
}

/** One file per group of `every` pages. */
export async function splitEvery(every: number) {
  if (!Number.isSafeInteger(every) || every < 1) return
  const pages = useDoc.getState().pages
  const groups = []
  for (let start = 0; start < pages.length; start += every) {
    const end = Math.min(start + every, pages.length)
    const label = end === start + 1 ? `p${end}` : `p${start + 1}-${end}`
    groups.push({ pages: pages.slice(start, end), label })
  }
  await downloadPdf(groups)
}
