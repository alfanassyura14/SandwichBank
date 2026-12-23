import { expect, test } from 'vitest'
import { balance, billPayment, dueDate, layers, safeToSpend, toCsv, trend } from './calc'
import { addMonths, isoDate } from './format'
import type { Data, Transaction } from './types'

const tx = (p: Partial<Transaction>): Transaction => ({
  id: Math.random().toString(), type: 'expense', amount: 0, category: 'makan', note: '', date: '2026-02-10',
  dependent_id: null, goal_id: null, bill_id: null, bill_period: null, ...p,
})
const data: Data = {
  profile: { name: 'A', share_family: 30, share_self: 50, share_future: 20 },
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
