import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { addMonths, isoDate, monthLabel, monthOf } from '../lib/format'

export function Sheet({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const el = ref.current!
    if (!el.open) el.showModal()
    el.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  }, [])
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onClose={onClose}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={id}>{title}</h2>
        <button type="button" className="icon-btn -mr-2" aria-label="Tutup" onClick={() => ref.current!.close()}><X /></button>
      </div>
      {children}
    </dialog>
  )
}

/** Form di dalam sheet: cegah kirim ganda, tutup hanya jika berhasil disimpan. */
export function SheetForm({ onSave, onDone, onDelete, children, disabled }: {
  onSave(): Promise<boolean>; onDone(): void; onDelete?(): Promise<boolean>; children: ReactNode; disabled?: boolean
}) {
  const [busy, setBusy] = useState(false)
  const [sure, setSure] = useState(false)
  const run = async (job: () => Promise<boolean>) => {
    if (busy) return
    setBusy(true)
    const ok = await job()
    setBusy(false)
    if (ok) onDone()
  }
  const submit = (e: FormEvent) => { e.preventDefault(); run(onSave) }
  return (
    <form onSubmit={submit} className="grid gap-4">
      {children}
      <div className="sticky -bottom-5 -mx-5 -mb-5 flex gap-3 border-t border-line bg-bg px-5 pt-3 pb-5">
        {onDelete && (
          <button type="button" className="btn btn-soft !text-danger" disabled={busy} onClick={() => (sure ? run(onDelete) : setSure(true))}>
            {sure ? 'Yakin hapus?' : 'Hapus'}
          </button>
        )}
        <button className="btn flex-1" disabled={busy || disabled}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
      </div>
    </form>
  )
}

export function MoneyInput({ value, onChange, label, big, min = 1, autoFocus }: {
  value: number; onChange(n: number): void; label: string; big?: boolean; min?: number; autoFocus?: boolean
}) {
  return (
    <label className="field">
      {label}
      <span className="relative block">
        <span className={`absolute inset-y-0 left-3.5 grid place-items-center text-muted ${big ? 'text-xl' : ''}`}>Rp</span>
        <input
          className={`input num ${big ? '!min-h-16 !pl-13 !text-3xl !font-bold' : '!pl-11'}`}
          inputMode="numeric" autoComplete="off" placeholder="0" required={min > 0} data-autofocus={autoFocus || undefined}
          value={value ? value.toLocaleString('id-ID') : ''}
          onChange={e => onChange(Number(e.target.value.replace(/\D/g, '').slice(0, 12)))}
        />
      </span>
    </label>
  )
}

export function Meter({ value, max, color, label }: { value: number; max: number; color: string; label: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-track">
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

export function MonthPicker({ month, onChange }: { month: string; onChange(m: string): void }) {
  const now = monthOf(isoDate())
  return (
    <div className="flex items-center gap-1">
      <button className="icon-btn" aria-label="Bulan sebelumnya" onClick={() => onChange(addMonths(month, -1))}><ChevronLeft /></button>
      <span className="min-w-32 text-center font-semibold" aria-live="polite">{monthLabel(month)}</span>
      <button className="icon-btn" aria-label="Bulan berikutnya" disabled={month >= now} onClick={() => onChange(addMonths(month, 1))}><ChevronRight /></button>
    </div>
  )
}

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1>{title}</h1>{children}</header>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="card grid justify-items-start gap-3 text-muted">{children}</div>
}
