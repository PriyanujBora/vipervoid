import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, ArrowRight, FileUp, History, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme-toggle'
import { OpenFailure, openFile, resumeSaved } from '@/lib/open-document'
import { peekSavedName } from '@/lib/persist'
import { useSession } from '@/store/session'
import { cn } from '@/lib/utils'
import { useOfflineStatus } from '@/hooks/use-offline'
import { EditorPreview } from './EditorPreview'
import { receiveHostFiles, reportIntakeError } from '@/lib/host-bridge'

// The dialog (and Radix' focus/scroll machinery) is only needed for protected files.
const PasswordDialog = lazy(() => import('./PasswordDialog').then((m) => ({ default: m.PasswordDialog })))

type Pending = { kind: 'file'; file: File } | { kind: 'resume'; name: string }

export function Landing() {
  const inputRef = useRef<HTMLInputElement>(null)
  const chooseRef = useRef<HTMLButtonElement>(null)
  const resumeRef = useRef<HTMLButtonElement>(null)
  const opening = useRef(false)
  const status = useSession((s) => s.status)
  const progress = useSession((s) => s.progress)
  const { ready: offlineReady } = useOfflineStatus()
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyName, setBusyName] = useState<string | null>(null)
  const [savedName, setSavedName] = useState<string | null>(null)
  const [pwd, setPwd] = useState<{ pending: Pending; wrong: boolean } | null>(null)
  const passwordOpen = pwd !== null

  useEffect(() => {
    let generation = 0
    const refresh = async () => {
      const request = ++generation
      const name = await peekSavedName()
      if (request === generation) setSavedName(name)
    }
    void refresh()
    window.addEventListener('focus', refresh)
    return () => {
      generation++
      window.removeEventListener('focus', refresh)
    }
  }, [])

  const run = useCallback(async (pending: Pending, password?: string) => {
    if (opening.current) return
    opening.current = true
    setError(null)
    setBusyName(pending.kind === 'file' ? pending.file.name : pending.name)
    try {
      if (pending.kind === 'file') await openFile(pending.file, password)
      else await resumeSaved(password)
      setPwd(null)
    } catch (err) {
      const info = err instanceof OpenFailure ? err.info : { kind: 'invalid' as const, message: String(err) }
      if (info.kind === 'password') setPwd({ pending, wrong: info.retry })
      else {
        setPwd(null)
        setError(info.message)
        if (pending.kind === 'file') reportIntakeError(info.message)
        if (pending.kind === 'resume') {
          const name = await peekSavedName()
          if (!name && document.activeElement === resumeRef.current) chooseRef.current?.focus()
          setSavedName(name)
        }
      }
    } finally {
      opening.current = false
      setBusyName(null)
    }
  }, [])

  const accept = useCallback(
    (files: ArrayLike<File> | null | undefined) => {
      const file = files?.[0]
      if (!file || opening.current || passwordOpen) return
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
      if (!isPdf) {
        setError('That isn’t a PDF. Choose a file ending in .pdf.')
        reportIntakeError('Choose a file ending in .pdf.')
        return
      }
      void run({ kind: 'file', file })
    },
    [run, passwordOpen],
  )
  useEffect(() => receiveHostFiles(accept), [accept])

  // While the landing page sits idle, warm up what opening a file needs: pdf.js + its worker and the
  // editor's code (all local and lazily loaded; the landing bundle itself doesn't grow).
  useEffect(() => {
    const warm = () => {
      void import('@/lib/pdf/pdfjs').then((m) => m.loadPdfJs()).catch(() => {})
      void import('@/features/editor/Editor').catch(() => {})
    }
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(warm, { timeout: 3000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = setTimeout(warm, 1200)
    return () => clearTimeout(id)
  }, [])

  // The whole window is a drop target.
  useEffect(() => {
    let depth = 0
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files')
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      if (passwordOpen || opening.current) return
      depth++
      setDragging(true)
    }
    const over = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault()
    }
    const leave = () => {
      depth = Math.max(0, depth - 1)
      if (!depth) setDragging(false)
    }
    const drop = (e: DragEvent) => {
      if (hasFiles(e) || e.dataTransfer?.files.length) e.preventDefault()
      depth = 0
      setDragging(false)
      accept(e.dataTransfer?.files)
    }
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragover', over)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  }, [accept, passwordOpen])

  const loading = status === 'loading' || busyName !== null
  const canDrop = !matchMedia('(pointer: coarse)').matches

  return (
    <div className="relative flex min-h-full flex-col">
      <span className="absolute top-[max(1.25rem,env(safe-area-inset-top))] left-4 flex h-11 items-center gap-2.5 text-sm font-semibold tracking-tight sm:left-8 lg:left-[max(3rem,calc((100%_-_74rem)/2))]">
        <span
          className="grid size-7 place-items-center rounded-md bg-foreground text-[10px] font-bold text-background"
          aria-hidden
        >
          PDF
        </span>
        Free PDF Editor
      </span>
      <ThemeToggle className="absolute top-[max(1.25rem,env(safe-area-inset-top))] right-4 size-11 rounded-full sm:right-8 md:size-11 lg:right-[max(3rem,calc((100%_-_74rem)/2))]" />

      <main className="mx-auto grid w-full max-w-7xl flex-1 content-center items-center gap-8 px-4 pt-[max(6rem,calc(env(safe-area-inset-top)_+_4.5rem))] pb-8 sm:gap-10 sm:px-8 sm:pb-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12 lg:px-12 lg:pb-16">
        <section className="min-w-0">
          <h1 className="text-[clamp(2.625rem,5vw,4.5rem)] leading-[0.99] font-semibold tracking-[-0.065em] text-balance">
            Edit PDFs right in your browser.
          </h1>
          <p className="mt-4 max-w-[37ch] text-base leading-relaxed text-pretty text-muted-foreground sm:mt-5 sm:text-lg">
            Fix text, fill forms, sign, annotate, or redact. Merge and compress files in the same workspace.
          </p>
          <div
            className={cn(
              'mt-6 max-w-md rounded-2xl border border-dashed bg-muted/35 p-3 transition-colors sm:mt-8 sm:p-4',
              dragging && !loading
                ? 'border-brand bg-brand/10'
                : 'pointer-coarse:border-0 pointer-coarse:bg-transparent pointer-coarse:p-0',
            )}
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
              <Button
                ref={chooseRef}
                type="button"
                size="lg"
                className="h-12 rounded-xl bg-[oklch(0.56_0.22_268)] px-4 text-base text-white hover:bg-[oklch(0.585_0.195_268)] focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-solid focus-visible:outline-[#6f86fa] active:bg-[oklch(0.51_0.23_268)] aria-disabled:cursor-wait aria-disabled:bg-[oklch(0.49_0.11_268)] aria-disabled:hover:bg-[oklch(0.49_0.11_268)] aria-disabled:active:bg-[oklch(0.49_0.11_268)]"
                aria-disabled={loading}
                onClick={() => !loading && !opening.current && inputRef.current?.click()}
              >
                <FileUp aria-hidden /> Choose PDF
              </Button>
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {dragging && !loading ? 'Release to open' : canDrop ? 'or drop a PDF here' : ''}
              </p>
            </div>
            {savedName && (
              <Button
                ref={resumeRef}
                type="button"
                variant="ghost"
                className="mt-2 h-11 max-w-full justify-start gap-2 px-2 text-foreground aria-disabled:opacity-55"
                aria-disabled={loading}
                onClick={() => !loading && !opening.current && void run({ kind: 'resume', name: savedName })}
              >
                <History className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate">Continue “{savedName}”</span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Button>
            )}
            {loading && <LoadingState name={busyName ?? 'PDF'} progress={progress} />}
            {error && (
              <p
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {error}
              </p>
            )}
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground sm:mt-4">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="size-4 shrink-0" aria-hidden /> Files never leave your device
            </span>
            {offlineReady && (
              <strong className="font-semibold text-foreground" data-testid="offline-badge">
                Works offline
              </strong>
            )}
          </p>
        </section>
        <EditorPreview />
      </main>

      <footer className="border-t">
        <div className="mx-auto max-w-7xl px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] text-sm text-muted-foreground sm:px-8 lg:px-12">
          <TrustStrip />
        </div>
      </footer>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          accept(e.target.files)
          e.target.value = ''
        }}
      />

      {pwd && (
        <Suspense>
          <PasswordDialog
            busy={loading}
            wrong={pwd.wrong}
            fileName={pwd.pending.kind === 'file' ? pwd.pending.file.name : pwd.pending.name}
            onSubmit={(p) => void run(pwd.pending, p)}
            onCancel={() => {
              if (!opening.current) setPwd(null)
            }}
            onCloseAutoFocus={(e) => {
              e.preventDefault()
              const target = pwd.pending.kind === 'resume' ? resumeRef.current : chooseRef.current
              target?.focus()
            }}
          />
        </Suspense>
      )}
    </div>
  )
}

/** What the app promises, each one checkable (details on /about). */
function TrustStrip() {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2" data-testid="trust">
      <li>Free forever · no ads, no account</li>
      <li>
        <a
          href="?about=1"
          className="rounded-sm font-medium text-foreground underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          About & privacy
        </a>
      </li>
    </ul>
  )
}

function LoadingState({ name, progress }: { name: string; progress: number }) {
  const pct = Math.round(progress * 100)
  return (
    <div className="mt-4 flex w-full flex-col gap-2">
      <p className="w-full truncate font-medium" role="status">
        Opening {name}
      </p>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Opening PDF"
        aria-valuenow={pct || undefined}
      >
        <div
          className={cn('h-full rounded-full bg-brand transition-[width] duration-200', pct === 0 && 'w-1/4 animate-pulse')}
          style={pct > 0 ? { width: `${pct}%` } : undefined}
        />
      </div>
      <p className="text-sm text-muted-foreground tabular-nums">{pct > 0 ? `Reading pages… ${pct}%` : 'Parsing…'}</p>
    </div>
  )
}
