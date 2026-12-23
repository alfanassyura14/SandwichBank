import type { Bill, Data, Transaction } from './types'
import { addMonths, daysInMonth, monthOf } from './format'

const sum = (xs: Transaction[]) => xs.reduce((a, t) => a + t.amount, 0)
export const inMonth = (d: Data, month: string) => d.transactions.filter(t => monthOf(t.date) === month)

export function totals(txs: Transaction[]) {
  const of = (type: string) => sum(txs.filter(t => t.type === type))
  return { income: of('income'), expense: of('expense'), saving: of('saving') }
}

/** Uang di tangan: tabungan dianggap sudah disisihkan. */
export function balance(d: Data) {
  const t = totals(d.transactions)
  return t.income - t.expense - t.saving
}

export const isFamily = (t: Transaction) => t.type === 'expense' && (t.dependent_id !== null || t.category === 'keluarga')

/** Porsi sandwich: ke mana uang pergi bulan ini. */
export function layers(d: Data, month: string) {
  const txs = inMonth(d, month)
  const { expense, saving } = totals(txs)
  const family = sum(txs.filter(isFamily))
  return { family, self: expense - family, future: Math.max(0, saving) }
}

export const goalSaved = (d: Data, id: string) => sum(d.transactions.filter(t => t.type === 'saving' && t.goal_id === id))
export const dependentSpent = (d: Data, id: string, month: string) =>
  sum(inMonth(d, month).filter(t => t.type === 'expense' && t.dependent_id === id))
export const categorySpent = (d: Data, category: string, month: string) =>
  sum(inMonth(d, month).filter(t => t.type === 'expense' && t.category === category))

export function byCategory(d: Data, month: string) {
  const m = new Map<string, number>()
  for (const t of inMonth(d, month)) if (t.type === 'expense') m.set(t.category, (m.get(t.category) ?? 0) + t.amount)
  return [...m].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount)
}

export const billPayment = (d: Data, billId: string, month: string) =>
  d.transactions.find(t => t.bill_id === billId && t.bill_period === month)
export const dueDate = (b: Bill, month: string) =>
  `${month}-${String(Math.min(b.due_day, daysInMonth(month))).padStart(2, '0')}`

/**
 * Sisa aman = uang di tangan - tagihan yang belum dibayar - jatah keluarga yang belum terkirim.
 * Tagihan milik tanggungan sudah termasuk jatahnya, jadi diambil yang terbesar supaya tidak dihitung dua kali.
 */
export function safeToSpend(d: Data, today: string) {
  const month = monthOf(today)
  const unpaid = d.bills.filter(b => !billPayment(d, b.id, month))
  const billSum = (bs: Bill[]) => bs.reduce((a, b) => a + b.amount, 0)
  const bills = billSum(unpaid)
  const family = d.dependents.reduce((a, p) => {
    const left = Math.max(0, p.monthly_limit - dependentSpent(d, p.id, month))
    return a + Math.max(0, left - billSum(unpaid.filter(b => b.dependent_id === p.id)))
  }, 0)
  const bal = balance(d)
  const safe = bal - bills - family
  const daysLeft = daysInMonth(month) - Number(today.slice(8)) + 1
  return { balance: bal, bills, family, safe, daysLeft, perDay: Math.max(0, Math.floor(safe / daysLeft)) }
}

export const trend = (d: Data, end: string, n = 6) =>
  Array.from({ length: n }, (_, i) => {
    const month = addMonths(end, i - n + 1)
    return { month, ...totals(inMonth(d, month)) }
  })

const cell = (v: string | number) => {
  let s = String(v)
  // cegah teks dibaca sebagai rumus oleh Excel/Sheets
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return `"${s.replaceAll('"', '""')}"`
}
export const toCsv = (rows: (string | number)[][]) => '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n')
