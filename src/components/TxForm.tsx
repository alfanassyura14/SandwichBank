import { useState } from 'react'
import { useNavigate } from 'react-router'
import { goalSaved } from '../lib/calc'
import { expenseCategories, incomeCategories } from '../lib/categories'
import { useStore } from '../lib/data'
import { isoDate, rp } from '../lib/format'
import type { Receipt } from '../lib/receipt'
import type { Transaction, TxType } from '../lib/types'
import { ReceiptScan } from './ReceiptScan'
import { MoneyInput, Sheet, SheetForm } from './ui'

const types: [TxType, string][] = [['expense', 'Keluar'], ['income', 'Masuk'], ['saving', 'Nabung']]

export function TxForm({ tx, preset, onClose }: { tx?: Transaction; preset?: Partial<Transaction>; onClose(): void }) {
  const { data, insert, update, remove, toast } = useStore()
  const navigate = useNavigate()
  const start = tx ?? preset
  const [type, setType] = useState<TxType>(start?.type ?? 'expense')
  const [amount, setAmount] = useState(Math.abs(start?.amount ?? 0))
  const [withdraw, setWithdraw] = useState((start?.amount ?? 0) < 0)
  const [cat, setCat] = useState(start?.category ?? 'makan')
  const [dependent, setDependent] = useState(start?.dependent_id ?? '')
  const [goal, setGoal] = useState(start?.goal_id ?? data.goals[0]?.id ?? '')
  const [note, setNote] = useState(start?.note ?? '')
  const [date, setDate] = useState(start?.date ?? isoDate())

  const [scanned, setScanned] = useState(false)

  const fill = (r: Receipt) => {
    setType('expense')
    setCat(r.category)
    setAmount(r.amount ?? 0)
    setDate(r.date ?? isoDate())
    setNote(r.store)
    setScanned(true)
  }
  const twin = scanned && type === 'expense' && amount > 0 && data.transactions.find(t => t.type === 'expense' && t.date === date && t.amount === amount)

  const cats = type === 'income' ? incomeCategories : expenseCategories
  const changeType = (t: TxType) => { setType(t); setCat(t === 'income' ? 'gaji' : 'makan') }
  const noGoal = type === 'saving' && !data.goals.length

  const save = async () => {
    if (type === 'saving' && withdraw) {
      const saved = goalSaved(data, goal) - (tx?.goal_id === goal ? tx.amount : 0)
      if (amount > saved) { toast(`Tabungan ini cuma ada ${rp(saved)}.`); return false }
    }
    const row = {
      type, note: note.trim(), date,
      amount: type === 'saving' && withdraw ? -amount : amount,
      category: type === 'saving' ? 'tabungan' : cat,
      dependent_id: type === 'expense' ? dependent || null : null,
      goal_id: type === 'saving' ? goal || null : null,
      bill_id: tx?.bill_id ?? null, bill_period: tx?.bill_period ?? null,
    }
    return tx ? update('transactions', tx.id, row) : insert('transactions', row)
  }

  return (
    <Sheet title={tx ? 'Ubah catatan' : 'Catat uang'} onClose={onClose}>
      <SheetForm onSave={save} onDone={onClose} onDelete={tx && (() => remove('transactions', tx.id))} disabled={!amount || noGoal}>
        {!tx && !preset && <ReceiptScan onResult={fill} />}
        {!tx?.bill_id && (
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Jenis">
            {types.map(([t, label]) => <button key={t} type="button" className="chip justify-center font-semibold" aria-pressed={type === t} onClick={() => changeType(t)}>{label}</button>)}
          </div>
        )}
        <MoneyInput label="Nominal" big autoFocus value={amount} onChange={setAmount} />
        {twin && <p role="alert" className="text-sm font-semibold text-danger">Sudah ada catatan {rp(twin.amount)} di tanggal ini{twin.note && ` (${twin.note})`}. Jangan sampai tercatat dua kali.</p>}
        {type === 'saving' ? (noGoal
          ? <p>Belum ada target tabungan. <button type="button" className="font-bold underline" onClick={() => { onClose(); navigate('/tabungan') }}>Buat target dulu</button></p>
          : <>
            <label className="field">Target tabungan
              <select className="input" value={goal} onChange={e => setGoal(e.target.value)}>{data.goals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
            </label>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Arah">
              <button type="button" className="chip justify-center" aria-pressed={!withdraw} onClick={() => setWithdraw(false)}>Masukkan</button>
              <button type="button" className="chip justify-center" aria-pressed={withdraw} onClick={() => setWithdraw(true)}>Ambil lagi</button>
            </div>
          </>
        ) : (
          <fieldset>
            <legend className="mb-1.5 text-[15px] font-semibold">Kategori</legend>
            <div className="flex flex-wrap gap-2">
              {cats.map(({ id, label, icon: Icon }) => <button key={id} type="button" className="chip" aria-pressed={cat === id} onClick={() => setCat(id)}><Icon size={17} aria-hidden />{label}</button>)}
            </div>
          </fieldset>
        )}
        {type === 'expense' && data.dependents.length > 0 && (
          <label className="field">Buat siapa?
            <select className="input" value={dependent} onChange={e => setDependent(e.target.value)}>
              <option value="">Diri sendiri / umum</option>
              {data.dependents.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="field">Tanggal<input className="input" type="date" required max={isoDate()} value={date} onChange={e => setDate(e.target.value)} /></label>
          <label className="field">Catatan<input className="input" maxLength={200} placeholder="Opsional" value={note} onChange={e => setNote(e.target.value)} /></label>
        </div>
      </SheetForm>
    </Sheet>
  )
}
