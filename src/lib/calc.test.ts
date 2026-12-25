import { expect, test } from 'vitest'
import { balance, billPayment, billPeriods, dependentSpent, dueDate, layers, payCycle, safeToSpend, toCsv, trend } from './calc'
import { addMonths, isoDate } from './format'
import type { Data, Transaction } from './types'

const tx = (p: Partial<Transaction>): Transaction => ({
  id: Math.random().toString(), type: 'expense', amount: 0, category: 'makan', note: '', date: '2026-02-10',
  dependent_id: null, goal_id: null, bill_id: null, bill_period: null, ...p,
})
const data: Data = {
  profile: { name: 'A', share_family: 30, share_self: 50, share_future: 20, payday: null },
  dependents: [{ id: 'ibu', name: 'Ibu', relation: 'Orang tua', monthly_limit: 1000 }],
  goals: [], budgets: [],
  bills: [
    { id: 'listrik', name: 'Listrik', amount: 300, due_day: 31, category: 'rumah', dependent_id: 'ibu' },
    { id: 'kos', name: 'Kos', amount: 500, due_day: 5, category: 'rumah', dependent_id: null },
  ],
  transactions: [
    tx({ type: 'income', amount: 10000, category: 'gaji' }),
    tx({ amount: 400, category: 'keluarga', dependent_id: 'ibu' }),
    tx({ amount: 600 }),
    tx({ type: 'saving', amount: 2000, category: 'tabungan' }),
    tx({ type: 'saving', amount: -500, category: 'tabungan' }),
    tx({ amount: 500, category: 'rumah', bill_id: 'kos', bill_period: '2026-02' }),
  ],
}

test('saldo dan porsi', () => {
  expect(balance(data)).toBe(7000)
  expect(layers(data, '2026-02')).toEqual({ family: 400, self: 1100, future: 1500 })
})
test('sisa aman tidak menghitung tagihan tanggungan dua kali', () => {
  const s = safeToSpend(data, '2026-02-19')
  expect(s).toMatchObject({ bills: 300, family: 300, safe: 6400, daysLeft: 10, perDay: 640 })
})
test('sisa per hari tidak minus', () => {
  expect(safeToSpend({ ...data, transactions: [] }, '2026-02-28')).toMatchObject({ safe: -1500, perDay: 0, daysLeft: 1 })
})
test('status tagihan per bulan dan jatuh tempo di bulan pendek', () => {
  expect(billPayment(data, 'kos', '2026-02')).toBeTruthy()
  expect(billPayment(data, 'kos', '2026-03')).toBeUndefined()
  expect(dueDate(data.bills[0], '2026-02')).toBe('2026-02-28')
})
test('bulan lintas tahun dan tanggal lokal', () => {
  expect(addMonths('2026-01', -1)).toBe('2025-12')
  expect(trend(data, '2026-02').map(m => m.month)).toEqual(['2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02'])
  expect(isoDate(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01')
})
test('CSV aman dari rumus dan tanda kutip', () => {
  expect(toCsv([['=1+1', 'a"b', -5]])).toBe('\uFEFF"\'=1+1","a""b","-5"')
})

const paidOn = (payday: number | null, d: Partial<Data> = {}): Data => ({ ...data, ...d, profile: { ...data.profile, payday } })
const open = (d: Data, today: string) => billPeriods(d, today).filter(p => p.reserved).map(p => p.due)

test('siklus gajian: sebelum, tepat, dan sesudah tanggalnya', () => {
  expect(payCycle(25, '2026-12-24')).toEqual({ start: '2026-11-25', end: '2026-12-25' })
  expect(payCycle(25, '2026-12-25')).toEqual({ start: '2026-12-25', end: '2027-01-25' })
  expect(safeToSpend(paidOn(25), '2026-12-26')).toMatchObject({ daysLeft: 30, nextPay: '2027-01-25' })
  expect(safeToSpend(paidOn(25), '2026-12-24').daysLeft).toBe(1)
})
test('gajian tanggal 31 di bulan pendek', () => {
  expect(payCycle(31, '2026-02-27')).toEqual({ start: '2026-01-31', end: '2026-02-28' })
  expect(payCycle(31, '2026-02-28')).toEqual({ start: '2026-02-28', end: '2026-03-31' })
})
test('tanggal tidak tentu sama dengan bulan kalender', () => {
  for (const today of ['2026-02-01', '2026-02-19', '2026-02-28']) expect(safeToSpend(paidOn(null), today)).toEqual(safeToSpend(paidOn(1), today))
})
test('hanya tagihan sebelum gajian berikutnya yang disisihkan', () => {
  const none = { transactions: [] }
  expect(open(paidOn(25, none), '2026-04-10')).toEqual(['2026-03-31', '2026-04-05'])
  expect(open(paidOn(25, none), '2026-04-26')).toEqual(['2026-04-05', '2026-04-30', '2026-05-05'])
  expect(open(paidOn(null, none), '2026-04-26')).toEqual(['2026-04-05', '2026-04-30'])
})
test('tagihan bulan depan yang dibayar lebih awal tidak dipotong dua kali', () => {
  const d = paidOn(25)
  const early = { ...d, transactions: [...d.transactions, tx({ amount: 500, date: '2026-02-26', bill_id: 'kos', bill_period: '2026-03' })] }
  expect(safeToSpend(early, '2026-02-26').safe).toBe(safeToSpend(d, '2026-02-26').safe)
})
test('tagihan yang baru dibuat tidak menunggak dari bulan lalu', () => {
  const bills = [{ ...data.bills[0], created_at: '2026-04-02T05:00:00Z' }]
  expect(open(paidOn(25, { bills }), '2026-04-10')).toEqual([])
})
test('jatah keluarga mulai lagi saat gajian', () => {
  expect(dependentSpent(data, 'ibu', payCycle(25, '2026-02-24'))).toBe(400)
  expect(dependentSpent(data, 'ibu', payCycle(25, '2026-02-25'))).toBe(0)
})
