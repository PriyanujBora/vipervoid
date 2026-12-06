import type { PDFDocumentProxy } from 'pdfjs-dist'

/** Resolves once an actual PDF page canvas is on screen for this document. */
function createFirstPaint() {
  let resolve: () => void = () => {}
  const promise = new Promise<void>((r) => (resolve = r))
  const state = {
    promise,
    painted: false,
    done: () => {
      state.painted = true
      resolve()
    },
  }
  return state
}

const paints = new WeakMap<PDFDocumentProxy, ReturnType<typeof createFirstPaint>>()

export function firstPaint(pdf: PDFDocumentProxy) {
  let paint = paints.get(pdf)
  if (!paint) {
    paint = createFirstPaint()
    paints.set(pdf, paint)
  }
  return paint
}

/** Allow thumbnails to proceed when the first visible page is blank or fails to render. */
export function afterFirstPaint(pdf: PDFDocumentProxy | null, run: () => void) {
  if (!pdf) {
    run()
    return () => {}
  }
  let active = true
  const finish = () => {
    if (!active) return
    active = false
    clearTimeout(timer)
    run()
  }
  const timer = setTimeout(finish, 3000)
  void firstPaint(pdf).promise.then(finish)
  return () => {
    active = false
    clearTimeout(timer)
  }
}
