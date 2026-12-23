import { Download } from 'lucide-react'
import { useState } from 'react'
import { CategoryBars, TrendChart } from '../components/charts'
import { Empty, MonthPicker, PageHead } from '../components/ui'
import { byCategory, inMonth, toCsv, totals, trend } from '../lib/calc'
import { category } from '../lib/categories'
import { useStore } from '../lib/data'
import { isoDate, monthOf, rp } from '../lib/format'

const typeName = { income: 'Masuk', expense: 'Keluar', saving: 'Nabung' }

export default function Reports() {
  const { data } = useStore()
  const [month, setMonth] = useState(monthOf(isoDate()))
  const txs = inMonth(data, month)
  const t = totals(txs)
  const cats = byCategory(data, month)
  const rest = t.income - t.expense - t.saving

  const download = () => {
    const rows = [...txs].sort((a, b) => a.date.localeCompare(b.date)).map(x => [
      x.date, typeName[x.type], category(x.category).label, x.amount,
      data.dependents.find(p => p.id === x.dependent_id)?.name ?? '', data.goals.find(g => g.id === x.goal_id)?.name ?? '', x.note,
    ])
    const url = URL.createObjectURL(new Blob([toCsv([['Tanggal', 'Jenis', 'Kategori', 'Nominal', 'Untuk', 'Target tabungan', 'Catatan'], ...rows])], { type: 'text/csv;charset=utf-8' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `sandwichbank-${month}.csv` })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="mx-auto max-w-5xl px-5 pt-6 lg:px-8 lg:pt-9">
      <PageHead title="Laporan"><MonthPicker month={month} onChange={setMonth} /></PageHead>
      <dl className="num mb-7 grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
        {[['Masuk', t.income], ['Keluar', t.expense], ['Ditabung', t.saving], ['Sisa bulan ini', rest]].map(([k, v]) => (
          <div key={k} className="border-t-2 border-ink pt-2"><dt className="text-[15px] text-muted">{k}</dt><dd className={`text-xl font-bold ${Number(v) < 0 ? 'text-danger' : ''}`}>{rp(Number(v))}</dd></div>
        ))}
      </dl>
      <div className="grid gap-8 md:grid-cols-2">
        <section><h2 className="mb-3">Uang keluar ke mana?</h2>{cats.length ? <CategoryBars rows={cats} /> : <Empty>Belum ada pengeluaran di bulan ini.</Empty>}</section>
        <section><h2 className="mb-3">6 bulan terakhir</h2><div className="card"><TrendChart key={month} rows={trend(data, month)} /></div></section>
      </div>
      <button className="btn btn-soft mt-7" disabled={!txs.length} onClick={download}><Download size={20} aria-hidden />Unduh CSV bulan ini</button>
    </div>
  )
}
