import { create } from 'zustand'

export type Tool = 'select' | 'text' | 'edit-text' | 'redact' | 'sign' | 'annotate'

export type AnnotTool = 'highlight' | 'underline' | 'strike' | 'note' | 'ink' | 'rect' | 'arrow'

interface UiState {
  tool: Tool
  zoom: number
  selectedId: string | null
  /** Element whose text is being typed into the inline editor. */
  editingId: string | null
  /** Where the caret goes when editing starts (character index), e.g. the clicked position. */
  caret: number | null
  /** Live selection [start, end] of the inline editor; the canvas draws caret and highlight. */
  textSel: [number, number] | null
  /** Page id most visible in the viewport (drives the thumbnail highlight). */
  currentPageId: string | null
  thumbsOpen: boolean
  propsOpen: boolean
  theme: 'light' | 'dark'
  /** Signature dialog open; the signature waiting to be placed with a tap (Sign tool). */
  signOpen: boolean
  /** Extract / split dialog. */
  extractOpen: boolean
  compressOpen: boolean
  /** Annotate tool: which kind, and its colour per kind. */
  annotTool: AnnotTool
  annotColors: Record<AnnotTool, string>
  pendingSign: { png: Uint8Array; width: number; height: number; date: boolean } | null

  setTool: (t: Tool) => void
  setZoom: (z: number) => void
  select: (id: string | null) => void
  startEditing: (id: string | null, caret?: number | null) => void
  resetDocumentUi: (currentPageId?: string | null) => void
  set: (patch: Partial<UiState>) => void
}

export const MIN_ZOOM = 0.25
export const MAX_ZOOM = 5
export const clampZoom = (z: number) => (Number.isNaN(z) ? 1 : Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z)))

function initialTheme(): 'light' | 'dark' {
  try {
    const param = new URLSearchParams(location.search).get('theme')
    if (param === 'light' || param === 'dark') return param
    if (window.parent !== window) {
      const host = JSON.parse(localStorage.getItem('vipervoid.preferences') || 'null')
      if (host?.theme === 'light' || host?.theme === 'dark') return host.theme
    }
    let saved = localStorage.getItem('vipervoid:pdf-editor-theme')
    if (saved !== 'light' && saved !== 'dark') {
      saved = localStorage.getItem('vise:pdf-editor-theme') ?? localStorage.getItem('jellykit:pdf-editor-theme')
      if (saved === 'light' || saved === 'dark') localStorage.setItem('vipervoid:pdf-editor-theme', saved)
    }
    localStorage.removeItem('vise:pdf-editor-theme')
    localStorage.removeItem('jellykit:pdf-editor-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* storage unavailable */
  }
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const documentUi = {
  tool: 'select',
  zoom: 1,
  selectedId: null,
  editingId: null,
  caret: null,
  textSel: null,
  currentPageId: null,
  thumbsOpen: false,
  propsOpen: false,
  signOpen: false,
  extractOpen: false,
  compressOpen: false,
  annotTool: 'highlight',
  pendingSign: null,
} satisfies Partial<UiState>

export const useUi = create<UiState>()((set) => ({
  ...documentUi,
  theme: initialTheme(),
  annotColors: {
    highlight: '#ffd400',
    underline: '#e5484d',
    strike: '#e5484d',
    note: '#ffb224',
    ink: '#1d3fbf',
    rect: '#e5484d',
    arrow: '#e5484d',
  },

  setTool: (tool) =>
    set((s) => ({
      tool,
      editingId: null,
      caret: null,
      textSel: null,
      selectedId: tool !== 'select' && tool !== s.tool ? null : s.selectedId,
      pendingSign: tool === 'sign' ? s.pendingSign : null,
    })),
  setZoom: (z) => set({ zoom: clampZoom(z) }),
  select: (selectedId) =>
    set((s) => (s.editingId === selectedId ? { selectedId } : { selectedId, editingId: null, caret: null, textSel: null })),
  startEditing: (editingId, caret = null) =>
    set(editingId ? { editingId, selectedId: editingId, caret, textSel: null } : { editingId, caret: null, textSel: null }),
  resetDocumentUi: (currentPageId = null) => set({ ...documentUi, currentPageId }),
  set: (patch) =>
    set((s) => {
      if (patch.tool && patch.tool !== 'sign' && s.pendingSign) patch = { pendingSign: null, ...patch }
      if ('editingId' in patch && patch.editingId !== s.editingId) return { caret: null, textSel: null, ...patch }
      if ('selectedId' in patch && !('editingId' in patch) && s.editingId && patch.selectedId !== s.editingId) {
        return { editingId: null, caret: null, textSel: null, ...patch }
      }
      return patch
    }),
}))
