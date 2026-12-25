import type { Data, Transaction } from './types'
import { addMonths, isoDate, monthOf } from './format'

export function sampleData(): Data {
  const today = isoDate()
  const now = monthOf(today)
  const transactions: Transaction[] = []
  const add = (month: string, day: number, type: Transaction['type'], amount: number, category: string, note: string, extra: Partial<Transaction> = {}) => {
    const date = `${month}-${String(day).padStart(2, '0')}`
    if (date > today) return
    transactions.push({ id: `t${transactions.length}`, type, amount, category, note, date, dependent_id: null, goal_id: null, bill_id: null, bill_period: null, ...extra })
  }
  for (let i = 5; i >= 0; i--) {
    const m = addMonths(now, -i)
    const v = [0, 90, 40, 160, 70, 120][i] * 1000 // variasi kecil antar bulan
    add(m, 1, 'income', 6_500_000, 'gaji', 'Gaji bulanan')
    if (i % 2) add(m, 14, 'income', 850_000 + v, 'freelance', 'Desain logo')
    add(m, 1, 'expense', 1_000_000, 'keluarga', 'Kirim ke Ibu', { dependent_id: 'ibu' })
    add(m, 1, 'saving', 700_000, 'tabungan', 'Sisihkan di awal', { goal_id: 'darurat' })
    add(m, 1, 'expense', 1_100_000, 'rumah', 'Kos', { bill_id: 'kos', bill_period: m })
    add(m, 2, 'expense', 420_000 + v, 'makan', 'Belanja mingguan')
    add(m, 3, 'expense', 180_000, 'transport', 'Isi saldo e-money')
    add(m, 5, 'saving', 300_000, 'tabungan', 'Tabungan rumah', { goal_id: 'rumah' })
    add(m, 6, 'expense', 400_000, 'keluarga', 'Uang saku Dimas', { dependent_id: 'dimas' })
    add(m, 9, 'expense', 310_000 + v, 'makan', 'Makan siang kantor')
    add(m, 12, 'expense', 145_000, 'hiburan', 'Nonton sama teman')
    add(m, 16, 'expense', 230_000 + v, 'belanja', 'Skincare')
    add(m, 18, 'expense', 350_000, 'keluarga', 'Obat Ibu', { dependent_id: 'ibu' })
    add(m, 21, 'expense', 120_000, 'pulsa', 'Internet', { bill_id: 'internet', bill_period: m })
  }
  return {
    profile: { name: 'Raka', share_family: 30, share_self: 50, share_future: 20, payday: 1 },
    dependents: [
      { id: 'ibu', name: 'Ibu', relation: 'Orang tua', monthly_limit: 1_500_000 },
      { id: 'dimas', name: 'Dimas', relation: 'Adik', monthly_limit: 600_000 },
    ],
    goals: [
      { id: 'darurat', name: 'Dana darurat', target: 15_000_000, deadline: null },
      { id: 'rumah', name: 'DP rumah', target: 60_000_000, deadline: `${Number(now.slice(0, 4)) + 4}-12-31` },
    ],
    bills: [
      { id: 'kos', name: 'Kos', amount: 1_100_000, due_day: 1, category: 'rumah', dependent_id: null },
      { id: 'internet', name: 'Internet', amount: 120_000, due_day: 21, category: 'pulsa', dependent_id: null },
      { id: 'listrik', name: 'Listrik rumah Ibu', amount: 250_000, due_day: 28, category: 'keluarga', dependent_id: 'ibu' },
    ],
    budgets: [
      { id: 'b1', category: 'makan', amount: 900_000 },
      { id: 'b2', category: 'transport', amount: 350_000 },
      { id: 'b3', category: 'belanja', amount: 250_000 },
      { id: 'b4', category: 'hiburan', amount: 200_000 },
    ],
    transactions,
  }
}
