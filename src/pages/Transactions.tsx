import { useMemo, useState } from 'react'
import { TxForm } from '../components/TxForm'
import { TxRow } from '../components/TxRow'
import { Empty, MonthPicker, PageHead } from '../components/ui'
import { inMonth, totals } from '../lib/calc'
import { category, expenseCategories, incomeCategories } from '../lib/categories'
import { useStore } from '../lib/data'
import { dateLabel, isoDate, monthOf, rp } from '../lib/format'
import type { Transaction, TxType } from '../lib/types'

const filters: ['' | TxType, string][] = [['', 'Semua'], ['expense', 'Keluar'], ['income', 'Masuk'], ['saving', 'Nabung']]
const allCategories = [...new Map([...expenseCategories, ...incomeCategories].map(c => [c.id, c])).values()]

export default function Transactions() {
  const { data } = useStore()
  const [month, setMonth] = useState(monthOf(isoDate()))
  const [type, setType] = useState<'' | TxType>('')
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState<Transaction | null>(null)

  const rows = useMemo(() => {
    const names = new Map([...data.dependents, ...data.goals].map(x => [x.id, x.name]))
    const needle = q.trim().toLowerCase()
    return inMonth(data, month)
      .filter(t => (!type || t.type === type) && (!cat || t.category === cat)
        && (!needle || [t.note, category(t.category).label, names.get(t.dependent_id ?? ''), names.get(t.goal_id ?? '')].join(' ').toLowerCase().includes(needle)))
      .reverse().sort((a, b) => b.date.localeCompare(a.date))
  }, [data, month, type, cat, q])
  const days = [...new Set(rows.map(t => t.date))].map(d => [d, rows.filter(t => t.date === d)] as const)
  const t = totals(rows)

  return (
    <div className="mx-auto max-w-3xl px-5 pt-6 lg:px-8 lg:pt-9">
      <PageHead title="Transaksi"><MonthPicker month={month} onChange={setMonth} /></PageHead>
      <div className="mb-4 grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <input className="input" type="search" aria-label="Cari transaksi" placeholder="Cari catatan" value={q} onChange={e => setQ(e.target.value)} />
          <select className="input" aria-label="Kategori" value={cat} onChange={e => setCat(e.target.value)}>
            <option value="">Semua kategori</option>{allCategories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Jenis transaksi">
          {filters.map(([v, label]) => <button key={v} className="chip justify-center !px-1" aria-pressed={type === v} onClick={() => setType(v)}>{label}</button>)}
        </div>
      </div>
      <p className="mb-5 text-[15px] text-muted">Masuk <b className="text-ink">{rp(t.income)}</b>, keluar <b className="text-ink">{rp(t.expense)}</b>, ditabung <b className="text-ink">{rp(t.saving)}</b></p>
      {days.length ? days.map(([date, txs]) => (
        <section key={date} className="mb-5">
          <h2 className="mb-1 !font-sans !text-[15px] !font-bold text-muted">{dateLabel(date)}</h2>
          {txs.map(tx => <TxRow key={tx.id} tx={tx} onClick={() => setEdit(tx)} />)}
        </section>
      )) : <Empty>{q || type || cat ? 'Tidak ada yang cocok dengan filter ini.' : 'Belum ada catatan di bulan ini.'}</Empty>}
      {edit && <TxForm tx={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
