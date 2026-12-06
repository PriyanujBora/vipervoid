import { useEffect, useLayoutEffect, useRef } from 'react'
import Konva from 'konva'
import { useDoc } from '@/store/document'
import { sourceOf } from '@/lib/page-source'
import { clampZoom, useUi } from '@/store/ui'
import { PageView } from './PageView'
import { viewerBridge } from './viewer-bridge'

const PAGE_GAP = 16

interface Anchor {
  pageId: string
  fx: number
  fy: number
  cx: number
  cy: number
}

/** Zoom at which the current page fills the container width (capped at 150%). */
function fitWidthZoom(container: HTMLElement) {
  const { pages } = useDoc.getState()
  const { currentPageId } = useUi.getState()
  const page = pages.find((p) => p.id === currentPageId) ?? pages[0]
  if (!page) return 1
  const s = sourceOf(page).info
  const stack = container.firstElementChild
  const padding = stack ? getComputedStyle(stack) : null
  const avail = container.clientWidth - (padding ? parseFloat(padding.paddingLeft) + parseFloat(padding.paddingRight) : 0)
  return clampZoom(Math.min(1.5, avail / (page.rotation % 180 ? s.height : s.width)))
}

export function Viewer() {
  const ref = useRef<HTMLDivElement>(null)
  const anchor = useRef<Anchor | null>(null)
  const pages = useDoc((s) => s.pages)
  const zoom = useUi((s) => s.zoom)

  // Fit to width when a document opens.
  useLayoutEffect(() => {
    const el = ref.current
    if (el) useUi.getState().setZoom(fitWidthZoom(el))
  }, [])

  useEffect(() => {
    viewerBridge.scrollToPage = (pageId) => {
      ref.current?.querySelector(`[data-page-id="${CSS.escape(pageId)}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    }
    viewerBridge.fitWidth = () => ref.current && useUi.getState().setZoom(fitWidthZoom(ref.current))
    return () => {
      viewerBridge.scrollToPage = () => {}
      viewerBridge.fitWidth = () => {}
    }
  }, [])

  /** Remember which point of which page sits under (cx, cy). */
  const setAnchor = (cx: number, cy: number) => {
    const el = ref.current
    if (!el) return
    const box = el.getBoundingClientRect()
    let target: HTMLElement | null = null
    for (const p of el.querySelectorAll<HTMLElement>('[data-page-id]')) {
      const r = p.getBoundingClientRect()
      if (r.bottom >= cy) {
        target = p
        break
      }
    }
    if (!target) return
    const r = target.getBoundingClientRect()
    anchor.current = {
      pageId: target.dataset.pageId!,
      fx: (cx - r.left) / r.width,
      fy: (cy - r.top) / r.height,
      cx: cx - box.left,
      cy: cy - box.top,
    }
  }

  // After a zoom change, scroll so the anchored point stays put.
  useLayoutEffect(() => {
    const el = ref.current
    const a = anchor.current
    if (!el || !a) return
    anchor.current = null
    const page = el.querySelector<HTMLElement>(`[data-page-id="${CSS.escape(a.pageId)}"]`)
    if (!page) return
    const box = el.getBoundingClientRect()
    const r = page.getBoundingClientRect()
    el.scrollLeft += r.left - box.left + a.fx * r.width - a.cx
    el.scrollTop += r.top - box.top + a.fy * r.height - a.cy
  }, [zoom])

  const zoomAt = (zoom: number, x: number, y: number) => {
    const ui = useUi.getState()
    const next = clampZoom(zoom)
    if (ui.zoom === next) return
    anchor.current = null
    setAnchor(x, y)
    ui.setZoom(next)
  }

  // Ctrl/⌘ + wheel (and trackpad pinch, which arrives as ctrl+wheel).
  useEffect(() => {
    const el = ref.current!
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const ui = useUi.getState()
      const factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0025))
      zoomAt(ui.zoom * factor, e.clientX, e.clientY)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // Two-finger pinch on touch screens.
  useEffect(() => {
    const el = ref.current!
    let start: { dist: number; zoom: number } | null = null
    let end = 0
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const mid = (t: TouchList) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 })
    const onStart = (e: TouchEvent) => {
      clearTimeout(end)
      if (e.touches.length === 1) viewerBridge.pinching = false
      if (e.touches.length !== 2) return
      start = { dist: Math.max(1, dist(e.touches)), zoom: useUi.getState().zoom }
      viewerBridge.pinching = true
      // Cancel any element drag the first finger began.
      Konva.stages.filter((stage) => el.contains(stage.container())).forEach((stage) => {
        stage.find('Transformer').forEach((n) => (n as Konva.Transformer).stopTransform())
        stage.find('.element').forEach((node) => node.isDragging() && node.stopDrag())
      })
    }
    const onMove = (e: TouchEvent) => {
      if (!start || e.touches.length !== 2) return
      e.preventDefault()
      const m = mid(e.touches)
      zoomAt(start.zoom * (dist(e.touches) / start.dist), m.x, m.y)
    }
    const onEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) start = null
      if (e.touches.length === 0) end = window.setTimeout(() => { viewerBridge.pinching = false }, 0)
    }
    el.addEventListener('touchstart', onStart, { passive: true, capture: true })
    el.addEventListener('touchmove', onMove, { passive: false })
    el.addEventListener('touchend', onEnd)
    el.addEventListener('touchcancel', onEnd)
    return () => {
      clearTimeout(end)
      viewerBridge.pinching = false
      el.removeEventListener('touchstart', onStart, true)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onEnd)
    }
  }, [])

  // Track the page in the middle of the viewport.
  useEffect(() => {
    const el = ref.current!
    let raf = 0
    const update = () => {
      raf = 0
      const box = el.getBoundingClientRect()
      const mid = box.top + box.height * 0.4
      // Pages are stacked top to bottom: binary search instead of measuring every page (2,000-page files).
      const pages = el.querySelectorAll<HTMLElement>('[data-page-id]')
      let lo = 0
      let hi = pages.length - 1
      while (lo < hi) {
        const m = (lo + hi) >> 1
        if (pages[m].getBoundingClientRect().bottom + PAGE_GAP / 2 >= mid) hi = m
        else lo = m + 1
      }
      const id = pages[lo]?.dataset.pageId ?? null
      if (useUi.getState().currentPageId !== id) useUi.getState().set({ currentPageId: id })
    }
    const onScroll = () => (raf ||= requestAnimationFrame(update))
    el.addEventListener('scroll', onScroll, { passive: true })
    const resize = new ResizeObserver(onScroll)
    resize.observe(el)
    if (el.firstElementChild) resize.observe(el.firstElementChild)
    update()
    return () => {
      el.removeEventListener('scroll', onScroll)
      resize.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [pages])

  return (
    <div
      ref={ref}
      data-testid="viewer"
      className="relative h-full overflow-auto overscroll-contain bg-workspace [touch-action:pan-x_pan-y]"
      onPointerDown={(e) => {
        // Clicking the grey workspace (not a page) clears the selection.
        if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.workspace) useUi.getState().select(null)
      }}
    >
      <div
        data-workspace="1"
        className="mx-auto flex w-max min-w-full flex-col items-center px-3 py-4 sm:px-8 sm:py-8"
        style={{ gap: PAGE_GAP }}
      >
        {pages.map((p, i) => (
          <PageView key={p.id} page={p} index={i} zoom={zoom} />
        ))}
      </div>
    </div>
  )
}
