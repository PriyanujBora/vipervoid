import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Copy, FilePlus, FilePlus2, GripVertical, RotateCw, Scissors, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useInView } from '@/hooks/use-in-view'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { cn } from '@/lib/utils'
import { undo, useDoc } from '@/store/document'
import { useSession } from '@/store/session'
import { addBlankPage, duplicatePage, pickPdfToInsert } from './page-actions'
import { afterFirstPaint } from './first-paint'
import { isMainPage, sourceOf } from '@/lib/page-source'
import { useUi } from '@/store/ui'
import type { PageItem } from '@/types'
import { choose } from './choice'
import { viewerBridge } from './viewer-bridge'

const THUMB_W = 132
/**
 * Thumbnails render one at a time: each decodes its page in full (a scan page is tens of MB), and in
 * between the pdf.js worker gets the chance to release what the last one used.
 */
let queue: Promise<unknown> = Promise.resolve()
const enqueue = (job: () => Promise<void>) => {
  const run = queue.then(job, job)
  queue = run.catch(() => {})
  return run
}

const thumbCache = new WeakMap<PDFDocumentProxy, Map<string, Blob>>()

/** Small lazily-rendered page preview, cached per (source page, rotation). */
const ThumbImage = memo(function ThumbImage({ page }: { page: PageItem }) {
  const ref = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const mainPdf = useSession((s) => s.pdf)
  useSession((s) => s.docs)
  useSession((s) => s.sourcePages)
  const src = sourceOf(page)
  const { pdf, info } = src
  const visible = useInView(ref, '[data-thumbs-scroll]', '200px 0px')
  const key = `${src.key}:${page.rotation}`
  const cache = pdf ? thumbCache.get(pdf) : undefined
  const [rendered, setRendered] = useState<{ pdf: PDFDocumentProxy; key: string; image: Blob } | null>(null)
  const image = cache?.get(key) ?? (rendered?.pdf === pdf && rendered?.key === key ? rendered.image : null)
  useLayoutEffect(() => {
    const el = img.current
    if (!image || !el) return
    const url = URL.createObjectURL(image)
    el.src = url
    return () => URL.revokeObjectURL(url)
  }, [image])
  const rot = (info.rotate + page.rotation) % 360
  const w = rot % 180 === info.rotate % 180 ? info.width : info.height
  const h = rot % 180 === info.rotate % 180 ? info.height : info.width

  useEffect(() => {
    if (!visible || !pdf || thumbCache.get(pdf)?.has(key)) return
    let alive = true
    let task: RenderTask | undefined
    const cancelWait = afterFirstPaint(mainPdf, () => void enqueue(async () => {
      if (!alive) return
      const p = await pdf.getPage(src.index + 1)
      if (!alive) return
      const found = thumbCache.get(pdf)?.get(key)
      if (found) {
        setRendered({ pdf, key, image: found })
        return
      }
      const scale = (THUMB_W * Math.min(2, devicePixelRatio || 1)) / w
      const vp = p.getViewport({ scale, rotation: rot })
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(vp.width)
      canvas.height = Math.ceil(vp.height)
      task = p.render({ canvas, viewport: vp })
      await task.promise
      p.cleanup()
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.8))
      if (!blob || !alive) return
      let cache = thumbCache.get(pdf)
      if (!cache) thumbCache.set(pdf, (cache = new Map()))
      cache.set(key, blob)
      setRendered({ pdf, key, image: blob })
    }).catch(() => {}))
    return () => {
      alive = false
      cancelWait()
      task?.cancel()
    }
  }, [visible, pdf, mainPdf, key, src.index, rot, w])

  return (
    <div
      ref={ref}
      className="overflow-hidden rounded-md bg-white shadow-[var(--page-shadow)]"
      style={{ width: THUMB_W, aspectRatio: `${w} / ${h}` }}
    >
      {image && <img ref={img} alt="" draggable={false} className="size-full object-contain" />}
    </div>
  )
})

/** Memoised, and each thumb watches "am I current" itself: scrolling re-renders two thumbnails, not the list. */
const SortableThumb = memo(function SortableThumb({
  page,
  index,
  canDelete,
}: {
  page: PageItem
  index: number
  canDelete: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: page.id })
  const active = useUi((s) => s.currentPageId === page.id)
  return (
    <li
      ref={setNodeRef}
      // Offscreen thumbnails skip layout (2,000-page files); "auto" remembers each one's real height.
      style={{ transform: CSS.Transform.toString(transform), transition, contentVisibility: 'auto', containIntrinsicSize: 'auto 156px auto 258px' }}
      className={cn(
        'group relative flex flex-col items-center gap-1.5 rounded-xl p-2 select-none',
        isDragging && 'z-10 opacity-80',
      )}
      data-thumb-index={index}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={() => {
          viewerBridge.scrollToPage(page.id)
          useUi.getState().set({ currentPageId: page.id, thumbsOpen: false })
        }}
        aria-label={`Page ${index + 1}. Drag to reorder.`}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'cursor-grab touch-manipulation rounded-lg p-1 ring-2 ring-transparent transition-shadow outline-none focus-visible:ring-ring active:cursor-grabbing',
          active && 'ring-brand',
        )}
      >
        <ThumbImage page={page} />
      </button>
      <div className="flex w-full items-center justify-between px-1">
        <GripVertical className="size-4 text-muted-foreground/50" aria-hidden />
        <span className="text-xs text-muted-foreground tabular-nums">{index + 1}</span>
        <div className="flex">
          <button
            type="button"
            className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground lg:size-8"
            onClick={() => duplicatePage(page.id)}
            aria-label={`Duplicate page ${index + 1}`}
            data-testid="duplicate-page"
          >
            <Copy className="size-4" />
          </button>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground lg:size-8"
            onClick={() => useDoc.getState().rotatePage(page.id, 90)}
            aria-label={`Rotate page ${index + 1}`}
          >
            <RotateCw className="size-4" />
          </button>
          <button
            type="button"
            disabled={!canDelete}
            className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30 lg:size-8"
            onClick={async () => {
              // Bookmarks that lead to this page disappear with it: say so first.
              const marks = isMainPage(page) ? (useSession.getState().bookmarks[page.srcIndex] ?? []) : []
              if (marks.length) {
                const shown = marks.slice(0, 3).map((t) => `“${t}”`).join(', ') + (marks.length > 3 ? ` and ${marks.length - 3} more` : '')
                const ok = await choose({
                  title: `Delete page ${index + 1}?`,
                  description: (
                    <>
                      This page has {marks.length === 1 ? 'a bookmark' : `${marks.length} bookmarks`} ({shown}). Deleting the
                      page removes {marks.length === 1 ? 'it' : 'them'} from the downloaded PDF.
                    </>
                  ),
                  options: [
                    { value: 'delete', label: 'Delete page', variant: 'destructive' },
                    { value: 'cancel', label: 'Cancel', variant: 'outline' },
                  ],
                })
                if (ok !== 'delete') return
              }
              useDoc.getState().removePage(page.id)
              toast(`Page ${index + 1} deleted`, { action: { label: 'Undo', onClick: () => undo() } })
            }}
            aria-label={`Delete page ${index + 1}`}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
    </li>
  )
})

export function Thumbnails({ className }: { className?: string }) {
  const pages = useDoc((s) => s.pages)
  const pdf = useSession((s) => s.pdf)
  // Long documents: the first thumbnails now, the rest in idle chunks after the first page is drawn.
  const [limit, setLimit] = useState(40)
  useEffect(() => {
    if (limit >= pages.length) return
    let alive = true
    const cancelWait = afterFirstPaint(pdf, () => {
      const ric = (window as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 50))
      ric(() => alive && setLimit((l) => l + 200), { timeout: 500 })
    })
    return () => {
      alive = false
      cancelWait()
    }
  }, [limit, pages.length, pdf])
  // A stable list: a new array would change dnd-kit's context and re-render every thumbnail on scroll.
  const ids = useMemo(() => pages.slice(0, limit).map((p) => p.id), [pages, limit])
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const doc = useDoc.getState()
    const from = doc.pages.findIndex((p) => p.id === active.id)
    const to = doc.pages.findIndex((p) => p.id === over.id)
    doc.movePage(from, to)
  }

  return (
    <div data-thumbs-scroll className={cn('overflow-y-auto overscroll-contain', className)}>
      <div className="sticky top-0 z-10 grid grid-cols-3 gap-1 border-b bg-background p-1.5">
        {[
          { label: 'Add PDF', icon: FilePlus2, run: pickPdfToInsert, id: 'insert-pdf' },
          { label: 'Blank', icon: FilePlus, run: addBlankPage, id: 'blank-page' },
          { label: 'Extract', icon: Scissors, run: () => useUi.getState().set({ extractOpen: true }), id: 'extract-pages' },
        ].map((b) => (
          <button
            key={b.id}
            type="button"
            data-testid={b.id}
            onClick={b.run}
            title={b.id === 'insert-pdf' ? 'Insert pages from another PDF after this page' : b.id === 'blank-page' ? 'Insert a blank page after this page' : 'Extract or split pages into new PDFs'}
            className="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground lg:min-h-10"
          >
            <b.icon className="size-4" />
            {b.label}
          </button>
        ))}
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ol className="flex flex-col items-center gap-1 p-2" aria-label="Pages">
            {pages.slice(0, limit).map((p, i) => (
              <SortableThumb key={p.id} page={p} index={i} canDelete={pages.length > 1} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </div>
  )
}
