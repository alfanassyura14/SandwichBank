import type { Bill, Data, Transaction } from './types'
import { addMonths, daysBetween, daysInMonth, isoDate, monthOf } from './format'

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
/** Kiriman untuk satu orang selama siklus gajian. */
export const dependentSpent = (d: Data, id: string, { start, end }: Cycle) =>
  sum(d.transactions.filter(t => t.type === 'expense' && t.dependent_id === id && t.date >= start && t.date < end))
export const categorySpent = (d: Data, category: string, month: string) =>
  sum(inMonth(d, month).filter(t => t.type === 'expense' && t.category === category))

export function byCategory(d: Data, month: string) {
  const m = new Map<string, number>()
  for (const t of inMonth(d, month)) if (t.type === 'expense') m.set(t.category, (m.get(t.category) ?? 0) + t.amount)
  return [...m].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount)
}

export const billPayment = (d: Data, billId: string, month: string) =>
  d.transactions.find(t => t.bill_id === billId && t.bill_period === month)
/** Tanggal di bulan itu; tanggal 31 menjadi hari terakhir di bulan pendek. */
const dayIn = (month: string, day: number) => `${month}-${String(Math.min(day, daysInMonth(month))).padStart(2, '0')}`
export const dueDate = (b: Bill, month: string) => dayIn(month, b.due_day)

/** Dari gajian terakhir (`start`) sampai sebelum gajian berikutnya (`end`). */
export interface Cycle { start: string; end: string }
export function payCycle(payday: number | null | undefined, today: string): Cycle {
  const day = payday ?? 1 // tidak tentu: sama dengan bulan kalender
  const month = monthOf(today)
  const pay = dayIn(month, day)
  return today >= pay ? { start: pay, end: dayIn(addMonths(month, 1), day) } : { start: dayIn(addMonths(month, -1), day), end: pay }
}

export interface BillPeriod { bill: Bill; month: string; due: string; paid?: Transaction; /** Harus disisihkan dari gaji yang sekarang. */ reserved: boolean }
/**
 * Tagihan yang perlu dilihat sekarang: bulan ini, bulan depan kalau jatuh tempo sebelum gajian,
 * dan bulan lalu kalau jatuh tempo setelah gajian terakhir tapi belum dibayar.
 */
export function billPeriods(d: Data, today: string): BillPeriod[] {
  const { start, end } = payCycle(d.profile.payday, today)
  const now = monthOf(today)
  return d.bills.flatMap(bill => [-1, 0, 1].flatMap(n => {
    const month = addMonths(now, n)
    const due = dueDate(bill, month)
    const paid = billPayment(d, bill.id, month)
    if (n > 0 && due >= end) return []
    // Tagihan yang baru dibuat bulan ini tidak dianggap menunggak dari bulan lalu.
    if (n < 0 && (paid || due < start || (bill.created_at && isoDate(new Date(bill.created_at)) > due))) return []
    return [{ bill, month, due, paid, reserved: !paid && due < end }]
  })).sort((a, b) => a.due.localeCompare(b.due))
}

/**
 * Sisa aman sampai gajian berikutnya = uang di tangan - tagihan yang jatuh tempo sebelum itu - jatah keluarga yang belum terkirim.
 * Tagihan milik tanggungan sudah termasuk jatahnya, jadi diambil yang terbesar supaya tidak dihitung dua kali.
 */
export function safeToSpend(d: Data, today: string) {
  const cycle = payCycle(d.profile.payday, today)
  const unpaid = billPeriods(d, today).filter(p => p.reserved).map(p => p.bill)
  const billSum = (bs: Bill[]) => bs.reduce((a, b) => a + b.amount, 0)
  const bills = billSum(unpaid)
  const family = d.dependents.reduce((a, p) => {
    const left = Math.max(0, p.monthly_limit - dependentSpent(d, p.id, cycle))
    return a + Math.max(0, left - billSum(unpaid.filter(b => b.dependent_id === p.id)))
  }, 0)
  const bal = balance(d)
  const safe = bal - bills - family
  const daysLeft = daysBetween(today, cycle.end)
  return { balance: bal, bills, family, safe, daysLeft, nextPay: cycle.end, perDay: Math.max(0, Math.floor(safe / daysLeft)) }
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
