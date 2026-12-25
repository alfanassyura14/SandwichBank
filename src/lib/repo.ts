import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Data, Profile, TableName, Tables } from './types'
import { sampleData } from './sample'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

export const defaultProfile: Profile = { name: '', share_family: 30, share_self: 50, share_future: 20, payday: null }
export type Draft<K extends TableName> = Omit<Tables[K], 'id'>

export interface Repo {
  load(): Promise<Data>
  insert<K extends TableName>(table: K, row: Draft<K>): Promise<Tables[K]>
  update<K extends TableName>(table: K, id: string, row: Partial<Draft<K>>): Promise<Tables[K]>
  remove(table: TableName, id: string): Promise<void>
  saveProfile(p: Profile): Promise<void>
}

const columns: Record<TableName, string> = {
  dependents: 'id,name,relation,monthly_limit',
  goals: 'id,name,target,deadline',
  bills: 'id,name,amount,due_day,category,dependent_id,created_at',
  budgets: 'id,category,amount',
  transactions: 'id,type,amount,category,note,date,dependent_id,goal_id,bill_id,bill_period',
}
const PAGE = 1000

export function supabaseRepo(db: SupabaseClient, userId: string, fallbackName: string): Repo {
  // Supabase membatasi 1000 baris per permintaan; tanpa ini saldo bisa salah diam-diam.
  async function all<K extends TableName>(table: K): Promise<Tables[K][]> {
    const rows: Tables[K][] = []
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await db.from(table).select(columns[table]).order('created_at').order('id').range(from, from + PAGE - 1)
      if (error) throw error
      rows.push(...(data as unknown as Tables[K][]))
      if (data.length < PAGE) return rows
    }
  }
  return {
    async load() {
      const [profile, dependents, goals, bills, budgets, transactions] = await Promise.all([
        db.from('profiles').select('name,share_family,share_self,share_future,payday').maybeSingle(),
        all('dependents'), all('goals'), all('bills'), all('budgets'), all('transactions'),
      ])
      if (profile.error) throw profile.error
      return { profile: profile.data ?? { ...defaultProfile, name: fallbackName }, dependents, goals, bills, budgets, transactions }
    },
    async insert(table, row) {
      const { data, error } = await db.from(table).insert(row as never).select(columns[table]).single()
      if (error) throw error
      return data as never
    },
    async update(table, id, row) {
      const { data, error } = await db.from(table).update(row as never).eq('id', id).select(columns[table]).single()
      if (error) throw error
      return data as never
    },
    async remove(table, id) {
      const { error } = await db.from(table).delete().eq('id', id)
      if (error) throw error
    },
    async saveProfile(p) {
      // Baris profil dibuat trigger database saat daftar; .single() gagal kalau barisnya tidak ada.
      const { error } = await db.from('profiles').update(p).eq('user_id', userId).select('user_id').single()
      if (error) throw error
    },
  }
}

const DEMO = 'sandwichbank-demo'
export const clearDemo = () => localStorage.removeItem(DEMO)

/** Data contoh, tersimpan hanya di browser ini. */
export function demoRepo(): Repo {
  const read = (): Data => {
    const raw = localStorage.getItem(DEMO)
    if (raw) try { return JSON.parse(raw) } catch { /* rusak: mulai ulang */ }
    const fresh = sampleData()
    write(fresh)
    return fresh
  }
  const write = (d: Data) => localStorage.setItem(DEMO, JSON.stringify(d))
  return {
    async load() { return read() },
    async insert(table, row) {
      const d = read()
      const created = { ...row, id: crypto.randomUUID(), created_at: new Date().toISOString() }
      ;(d[table] as unknown[]).push(created)
      write(d)
      return created as never
    },
    async update(table, id, row) {
      const d = read()
      const target = (d[table] as { id: string }[]).find(r => r.id === id)
      if (!target) throw new Error('Data tidak ditemukan')
      Object.assign(target, row)
      write(d)
      return target as never
    },
    async remove(table, id) { write(withoutRow(read(), table, id)) },
    async saveProfile(p) { write({ ...read(), profile: p }) },
  }
}

/** Hapus baris dan lepaskan referensinya, sama seperti "on delete set null" di database. */
export function withoutRow(d: Data, table: TableName, id: string): Data {
  const next = { ...d, [table]: (d[table] as { id: string }[]).filter(r => r.id !== id) } as Data
  const ref = ({ dependents: 'dependent_id', goals: 'goal_id', bills: 'bill_id' } as const)[table as 'dependents']
  if (!ref) return next
  next.transactions = next.transactions.map(t => (t[ref] === id ? { ...t, [ref]: null } : t))
  if (table === 'dependents') next.bills = next.bills.map(b => (b.dependent_id === id ? { ...b, dependent_id: null } : b))
  return next
}
