import { useState } from 'react'
import { category } from '../lib/categories'
import { monthLabel, rp, rpShort } from '../lib/format'

export function TrendChart({ rows }: { rows: { month: string; income: number; expense: number }[] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(1, ...rows.flatMap(r => [r.income, r.expense]))
  const shown = rows[active ?? rows.length - 1]
  const series = [['income', 'Masuk', 'var(--self)'], ['expense', 'Keluar', 'var(--family)']] as const
  return (
    <div>
      <p className="mb-1 text-sm text-muted">{monthLabel(shown.month)}</p>
      <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-[15px]" aria-live="polite">
        {series.map(([k, label, color]) => (
          <span key={k} className="flex items-center gap-2"><i className="size-3 rounded-sm" style={{ background: color }} />{label} <b className="num">{rpShort(shown[k])}</b></span>
        ))}
      </div>
      <div className="flex h-40 items-stretch gap-1 border-b border-line" onMouseLeave={() => setActive(null)}>
        {rows.map((r, i) => (
          <button key={r.month} type="button" aria-label={`${monthLabel(r.month)}: masuk ${rp(r.income)}, keluar ${rp(r.expense)}`}
            className={`flex flex-1 items-end justify-center gap-[2px] rounded-t-lg ${active === i ? 'bg-track' : ''}`}
            onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}>
            {series.map(([k, , color]) => <span key={k} className="w-[30%] max-w-5 rounded-t" style={{ height: `${(r[k] / max) * 100}%`, background: color }} />)}
          </button>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-center text-[13px] text-muted">{rows.map(r => <span key={r.month} className="flex-1">{monthLabel(r.month, true)}</span>)}</div>
      <details className="mt-3 text-sm">
        <summary className="py-2 font-semibold">Lihat angka lengkap</summary>
        <table className="num w-full text-left text-[13px]">
          <thead><tr className="text-muted"><th className="py-1 font-medium">Bulan</th><th className="text-right font-medium">Masuk</th><th className="text-right font-medium">Keluar</th></tr></thead>
          <tbody>{rows.map(r => <tr key={r.month} className="border-t border-line"><td className="py-1.5">{monthLabel(r.month, true)}</td><td className="text-right">{rp(r.income)}</td><td className="text-right">{rp(r.expense)}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  )
}

export function CategoryBars({ rows }: { rows: { category: string; amount: number }[] }) {
  const max = Math.max(1, ...rows.map(r => r.amount))
  const total = rows.reduce((a, r) => a + r.amount, 0)
  return (
    <ul className="grid gap-3">
      {rows.map(r => {
        const { label, icon: Icon } = category(r.category)
        return (
          <li key={r.category} title={`${label}: ${rp(r.amount)}`}>
            <div className="mb-1 flex items-center justify-between gap-3 text-[15px]">
              <span className="flex items-center gap-2"><Icon size={18} aria-hidden />{label}</span>
              <span className="num"><b>{rpShort(r.amount)}</b> <span className="text-muted">{Math.round((r.amount / total) * 100)}%</span></span>
            </div>
            <div className="h-2.5 rounded-r" style={{ width: `${(r.amount / max) * 100}%`, background: 'var(--family)' }} />
          </li>
        )
      })}
    </ul>
  )
}
