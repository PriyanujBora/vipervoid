import { useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

interface Props {
  busy: boolean
  fileName: string
  wrong: boolean
  onSubmit: (password: string) => void
  onCancel: () => void
  onCloseAutoFocus: (event: Event) => void
}

export function PasswordDialog({ busy, fileName, wrong, onSubmit, onCancel, onCloseAutoFocus }: Props) {
  const [value, setValue] = useState('')
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onCancel()}>
      <DialogContent className="sm:max-w-sm" onCloseAutoFocus={onCloseAutoFocus} showCloseButton={!busy}>
        <DialogHeader>
          <div className="mb-2 grid size-10 place-items-center rounded-full bg-muted">
            <LockKeyhole className="size-5" />
          </div>
          <DialogTitle>Password required</DialogTitle>
          <DialogDescription className="break-all">
            “{fileName}” is protected. The password is used only on this device.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (busy || !value) return
            onSubmit(value)
            setValue('')
          }}
          className="grid gap-3"
          aria-busy={busy}
        >
          <Input
            type="password"
            autoFocus
            autoComplete="off"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Password"
            aria-label="Password"
            aria-invalid={wrong || undefined}
            readOnly={busy}
            className="h-11"
          />
          {wrong && !busy && (
            <p className="text-sm text-destructive" role="alert">
              That password didn’t work. Try again.
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" className="h-11" onClick={onCancel} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" className="h-11" aria-disabled={busy} disabled={!value && !busy}>
              {busy ? 'Unlocking…' : 'Unlock'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
