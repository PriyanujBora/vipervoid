import { useEffect } from 'react'
import { saveAssets, saveState } from '@/lib/persist'
import { deleteSelected } from '@/features/editor/actions'
import { activeInput } from '@/features/editor/active-input'
import { openSignature } from '@/features/editor/sign-actions'
import { redo, undo, useDoc } from '@/store/document'
import { useSession } from '@/store/session'
import { useUi } from '@/store/ui'

/** Debounced autosave of the document model and image assets to IndexedDB. */
export function useAutosave() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const flush = (pdf = useSession.getState().pdf) => {
      const { pages, elements, formValues } = useDoc.getState()
      const { fileName, pdf: current, sanitize, docs } = useSession.getState()
      if (!pdf || pdf !== current) return
      void saveState({ fileName, pages, elements, sanitize, formValues, docs: Object.entries(docs).map(([id, d]) => ({ id, name: d.name })) }).catch(() => {})
    }
    const schedule = (pdf: ReturnType<typeof useSession.getState>['pdf']) => {
      clearTimeout(timer)
      if (pdf) timer = setTimeout(() => flush(pdf), 600)
    }
    const unsubDoc = useDoc.subscribe((s, prev) => {
      if (s.pages === prev.pages && s.elements === prev.elements && s.formValues === prev.formValues) return
      schedule(useSession.getState().pdf)
    })
    const unsubAssets = useSession.subscribe((s, prev) => {
      if (s.pdf && s.pdf === prev.pdf && s.assets !== prev.assets) void saveAssets(s.assets).catch(() => {})
      if (s.pdf !== prev.pdf || s.sanitize !== prev.sanitize) schedule(s.pdf)
    })
    const onHide = () => document.visibilityState === 'hidden' && flush()
    document.addEventListener('visibilitychange', onHide)
    return () => {
      clearTimeout(timer)
      flush()
      unsubDoc()
      unsubAssets()
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [])
}

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

/** Desktop keyboard shortcuts. */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || useSession.getState().status !== 'ready') return
      const mod = e.ctrlKey || e.metaKey
      const ui = useUi.getState()
      const key = e.key.toLowerCase()
      if (ui.signOpen || ui.extractOpen || ui.compressOpen || ui.thumbsOpen || ui.propsOpen) return
      const target = e.target instanceof Element ? e.target : null
      if (target?.closest('[role="dialog"], [role="menu"], [role="listbox"], [data-field]') || isTyping(e.target)) return

      if (e.key === 'Escape') {
        if (ui.editingId) {
          activeInput.current?.blur()
          useUi.getState().startEditing(null)
        }
        else if (ui.selectedId) ui.select(null)
        else if (ui.tool !== 'select') ui.setTool('select')
        return
      }
      if (mod && (key === '=' || key === '+' || key === '-' || key === '0')) {
        e.preventDefault()
        ui.setZoom(key === '0' ? 1 : ui.zoom * (key === '-' ? 1 / 1.2 : 1.2))
        return
      }
      if (mod && key === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (mod && key === 'y') {
        e.preventDefault()
        redo()
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && ui.selectedId) {
        e.preventDefault()
        deleteSelected()
      } else if (!mod && !e.altKey) {
        if (key === 'v') ui.setTool('select')
        else if (key === 't') ui.setTool('text')
        else if (key === 'e') ui.setTool('edit-text')
        else if (key === 'r') ui.setTool('redact')
        else if (key === 's') openSignature()
        else if (key === 'a') ui.setTool('annotate')
        else if (ui.selectedId && e.key.startsWith('Arrow') && !target?.closest('[data-thumbs-scroll]')) {
          e.preventDefault()
          const { elements, pages } = useDoc.getState()
          const el = elements[ui.selectedId]
          if (!el || el.kind === 'text' && el.scan) return
          const rotation = pages.find((page) => page.id === el.pageId)?.rotation
          const step = e.shiftKey ? 10 : 1
          const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
          const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
          const [x, y] = rotation === 90 ? [dy, -dx] : rotation === 180 ? [-dx, -dy] : rotation === 270 ? [-dy, dx] : [dx, dy]
          useDoc.getState().updateElement(el.id, { x: el.x + x, y: el.y + y })
        } else if (key === 'enter' && ui.selectedId && !target?.closest('button, a, [role="button"]') && useDoc.getState().elements[ui.selectedId]?.kind === 'text') {
          e.preventDefault()
          ui.startEditing(ui.selectedId)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
