export type TxType = 'income' | 'expense' | 'saving'

export interface Profile { name: string; share_family: number; share_self: number; share_future: number; /** Tanggal gajian 1-31. null = tidak tentu, hitungan mengikuti bulan kalender. */ payday: number | null }
export interface Dependent { id: string; name: string; relation: string; monthly_limit: number }
export interface Goal { id: string; name: string; target: number; deadline: string | null }
export interface Bill { id: string; name: string; amount: number; due_day: number; category: string; dependent_id: string | null; created_at?: string }
export interface Budget { id: string; category: string; amount: number }
export interface Transaction {
  id: string; type: TxType; amount: number; category: string; note: string; date: string
  dependent_id: string | null; goal_id: string | null; bill_id: string | null; bill_period: string | null
}

export interface Tables { dependents: Dependent; goals: Goal; bills: Bill; budgets: Budget; transactions: Transaction }
export type TableName = keyof Tables
export type Data = { profile: Profile } & { [K in TableName]: Tables[K][] }
