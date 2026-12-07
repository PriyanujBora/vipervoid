import { useUi } from '@/store/ui'

const embedded = window.parent !== window
let intake: ((files: File[]) => void) | undefined
let pending: File[] | undefined
let ready = false

function send(message: object) {
  if (embedded) window.parent.postMessage(message, window.location.origin)
}

if (embedded) {
  window.addEventListener('message', (event: MessageEvent) => {
    if (event.source !== window.parent || event.origin !== window.location.origin) return
    const message = event.data
    if (!message || (message.type !== 'vipervoid:open' && message.type !== 'vipervoid:theme')) return
    if (message.theme === 'light' || message.theme === 'dark') useUi.setState({ theme: message.theme })
    if (message.type !== 'vipervoid:open') return
    if (!Array.isArray(message.files) || !message.files.every((file: unknown) => file instanceof File)) {
      reportIntakeError('The editor could not read the selected PDF.')
      return
    }
    if (!message.files.length) return
    if (intake) intake(message.files)
    else pending = message.files
  })
  window.addEventListener('keydown', (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      send({ type: 'vipervoid:spotlight' })
    }
  })
}

export function receiveHostFiles(listener: (files: File[]) => void) {
  intake = listener
  if (pending) {
    const files = pending
    pending = undefined
    listener(files)
  }
  if (!ready) {
    ready = true
    send({ type: 'vipervoid:ready' })
  }
  return () => { if (intake === listener) intake = undefined }
}

export function queueHostFiles(files: File[]) {
  pending = files
}

export function reportIntakeError(message: string) {
  send({ type: 'vipervoid:error', message })
}

export function reportPdfExport(blob: Blob, filename: string) {
  send({ type: 'vipervoid:export', blob, filename })
}
