import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { withoutRow, type Draft, type Repo } from './repo'
import type { Data, Profile, TableName, Tables } from './types'

interface Store {
  data: Data
  /** Semua aksi mengembalikan true jika berhasil; kegagalan ditampilkan sebagai toast. */
  insert<K extends TableName>(table: K, row: Draft<K>): Promise<boolean>
  update<K extends TableName>(table: K, id: string, row: Partial<Draft<K>>): Promise<boolean>
  remove(table: TableName, id: string): Promise<boolean>
  saveProfile(p: Profile): Promise<boolean>
  toast(msg: string): void
}
const Ctx = createContext<Store>(null!)
export const useStore = () => useContext(Ctx)

const reason = (e: unknown) => {
  const { code, message = '' } = (e ?? {}) as { code?: string; message?: string }
  if (code === '23505') return 'Data ini sudah ada.'
  if (code === '42P01' || code === 'PGRST205') return 'Tabel belum dibuat. Jalankan supabase/schema.sql di SQL Editor.'
  if (code === '42703' || code === 'PGRST204') return 'Database belum diperbarui. Jalankan file SQL terbaru di folder supabase lewat SQL Editor.'
  if (/fetch|network/i.test(message)) return 'Koneksi bermasalah. Cek internet kamu.'
  return message || 'Terjadi kesalahan.'
}

export function DataProvider({ repo, children }: { repo: Repo; children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(() => {
    setError('')
    repo.load().then(setData, e => setError(reason(e)))
  }, [repo])
  useEffect(load, [load])
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(''), 4000)
    return () => clearTimeout(t)
  }, [message])

  const actions = useMemo(() => {
    const run = async (job: () => Promise<(d: Data) => Data>) => {
      try {
        const apply = await job()
        setData(d => d && apply(d))
        return true
      } catch (e) {
        setMessage(`Belum tersimpan. ${reason(e)}`)
        return false
      }
    }
    return {
      insert: <K extends TableName>(table: K, row: Draft<K>) => run(async () => {
        const created = await repo.insert(table, row)
        return d => ({ ...d, [table]: [...d[table], created] })
      }),
      update: <K extends TableName>(table: K, id: string, row: Partial<Draft<K>>) => run(async () => {
        const saved = await repo.update(table, id, row)
        return d => ({ ...d, [table]: (d[table] as Tables[K][]).map(r => (r.id === id ? saved : r)) })
      }),
      remove: (table: TableName, id: string) => run(async () => {
        await repo.remove(table, id)
        return d => withoutRow(d, table, id)
      }),
      saveProfile: (p: Profile) => run(async () => {
        await repo.saveProfile(p)
        return d => ({ ...d, profile: p })
      }),
      toast: setMessage,
    }
  }, [repo])

  if (!data) return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      {error
        ? <div role="alert"><p className="mb-4 max-w-sm">Data belum bisa dimuat. {error}</p><button className="btn" onClick={load}>Coba lagi</button></div>
        : <p>Menyiapkan sandwich kamu…</p>}
    </main>
  )
  return (
    <Ctx value={{ data, ...actions }}>
      {children}
      <Toast message={message} />
    </Ctx>
  )
}

/** Popover supaya tetap terlihat di atas <dialog> yang sedang terbuka. */
function Toast({ message }: { message: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!message || !el) return
    el.showPopover()
    return () => el.hidePopover()
  }, [message])
  return <div ref={ref} popover="manual" role="status" className="toast">{message}</div>
}
