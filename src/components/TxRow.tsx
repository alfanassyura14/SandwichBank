import { category } from '../lib/categories'
import { useStore } from '../lib/data'
import { dateShort, rp } from '../lib/format'
import type { Transaction } from '../lib/types'

export function TxRow({ tx, onClick, showDate }: { tx: Transaction; onClick(): void; showDate?: boolean }) {
  const { data } = useStore()
  const { label, icon: Icon } = category(tx.category)
  const who = data.dependents.find(p => p.id === tx.dependent_id)?.name ?? data.goals.find(g => g.id === tx.goal_id)?.name
  const incoming = tx.type === 'income' || tx.amount < 0
  return (
    <button onClick={onClick} className="flex min-h-16 w-full items-center gap-3 rounded-xl px-1 py-2 text-left hover:bg-card">
      <span className="grid size-11 flex-none place-items-center rounded-xl bg-mustard text-on-mustard"><Icon size={20} aria-hidden /></span>
      <span className="flex-1">
        <span className="block truncate font-semibold">{tx.note || label}</span>
        <span className="block truncate text-sm text-muted">{[tx.note && label, who, showDate && dateShort(tx.date)].filter(Boolean).join(' · ')}</span>
      </span>
      <span className={`num flex-none font-bold ${incoming ? 'text-good' : ''}`}>{incoming ? '+' : '−'}{rp(Math.abs(tx.amount))}</span>
    </button>
  )
}
