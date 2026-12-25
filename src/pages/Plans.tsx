import { Check, Pencil, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { TxForm } from '../components/TxForm'
import { Empty, Meter, MoneyInput, PageHead, Sheet, SheetForm } from '../components/ui'
import { billPeriods, categorySpent, dependentSpent, goalSaved, payCycle, type BillPeriod } from '../lib/calc'
import { category, expenseCategories } from '../lib/categories'
import { useStore } from '../lib/data'
import { dateShort, isoDate, monthLabel, monthOf, rp } from '../lib/format'
import type { Bill, Budget, Dependent, Goal, Transaction } from '../lib/types'

const Page = ({ children }: { children: ReactNode }) => <div className="mx-auto max-w-4xl px-5 pt-6 lg:px-8 lg:pt-9">{children}</div>
const AddButton = ({ onClick, children }: { onClick(): void; children: ReactNode }) => <button className="btn" onClick={onClick}><Plus size={20} aria-hidden />{children}</button>
const EditButton = ({ name, onClick }: { name: string; onClick(): void }) => <button className="icon-btn -mt-2 -mr-2" aria-label={`Ubah ${name}`} onClick={onClick}><Pencil size={18} /></button>
const grid = 'grid gap-4 md:grid-cols-2'
const thisMonth = () => monthOf(isoDate())

export function Family() {
  const { data } = useStore()
  const [edit, setEdit] = useState<Dependent | 'new' | null>(null)
  const [send, setSend] = useState<Partial<Transaction> | null>(null)
  const cycle = payCycle(data.profile.payday, isoDate())
  const total = data.dependents.reduce((a, p) => a + dependentSpent(data, p.id, cycle), 0)
  return (
    <Page>
      <PageHead title="Keluarga"><AddButton onClick={() => setEdit('new')}>Tambah orang</AddButton></PageHead>
      {data.dependents.length ? <>
        <p className="mb-5 text-muted">{data.profile.payday ? `Sejak gajian ${dateShort(cycle.start)}` : monthLabel(thisMonth())}: sudah terkirim <b className="text-ink">{rp(total)}</b></p>
        <div className={grid}>{data.dependents.map(p => {
          const spent = dependentSpent(data, p.id, cycle)
          const over = p.monthly_limit > 0 && spent > p.monthly_limit
          return (
            <article key={p.id} className="card grid gap-3">
              <div className="flex justify-between gap-3"><div><h2>{p.name}</h2><p className="text-sm text-muted">{p.relation}</p></div><EditButton name={p.name} onClick={() => setEdit(p)} /></div>
              <p className="num text-2xl font-bold">{rp(spent)}</p>
              {p.monthly_limit > 0 && <>
                <Meter value={spent} max={p.monthly_limit} color="var(--family)" label={`Jatah ${p.name} terpakai`} />
                <p className={`text-[15px] ${over ? 'font-bold text-danger' : 'text-muted'}`}>{over ? `Lewat ${rp(spent - p.monthly_limit)} dari jatah ${rp(p.monthly_limit)}` : `Sisa ${rp(p.monthly_limit - spent)} dari jatah ${rp(p.monthly_limit)}`}</p>
              </>}
              <button className="btn btn-soft" onClick={() => setSend({ type: 'expense', category: 'keluarga', dependent_id: p.id })}>Catat kiriman</button>
            </article>
          )
        })}</div>
      </> : <Empty>Tambahkan orang yang kamu bantu, lalu tentukan jatah bulanannya biar tetap ada porsi buat kamu.</Empty>}
      {edit && <DependentForm item={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {send && <TxForm preset={send} onClose={() => setSend(null)} />}
    </Page>
  )
}
function DependentForm({ item, onClose }: { item?: Dependent; onClose(): void }) {
  const { insert, update, remove } = useStore()
  const [name, setName] = useState(item?.name ?? '')
  const [relation, setRelation] = useState(item?.relation ?? 'Orang tua')
  const [limit, setLimit] = useState(item?.monthly_limit ?? 0)
  const row = { name: name.trim(), relation, monthly_limit: limit }
  return (
    <Sheet title={item ? `Ubah ${item.name}` : 'Tambah orang'} onClose={onClose}>
      <SheetForm onDone={onClose} disabled={!row.name} onSave={() => (item ? update('dependents', item.id, row) : insert('dependents', row))} onDelete={item && (() => remove('dependents', item.id))}>
        <label className="field">Nama<input className="input" required maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
        <label className="field">Hubungan<select className="input" value={relation} onChange={e => setRelation(e.target.value)}>{['Orang tua', 'Adik', 'Kakak', 'Anak', 'Pasangan', 'Kerabat'].map(r => <option key={r}>{r}</option>)}</select></label>
        <MoneyInput label="Jatah per bulan (opsional)" min={0} value={limit} onChange={setLimit} />
      </SheetForm>
    </Sheet>
  )
}

export function Budgets() {
  const { data } = useStore()
  const [edit, setEdit] = useState<Budget | 'new' | null>(null)
  const month = thisMonth()
  const free = expenseCategories.filter(c => !data.budgets.some(b => b.category === c.id))
  return (
    <Page>
      <PageHead title="Anggaran">{free.length > 0 && <AddButton onClick={() => setEdit('new')}>Tambah batas</AddButton>}</PageHead>
      {data.budgets.length ? <div className={grid}>{data.budgets.map(b => {
        const { label, icon: Icon } = category(b.category)
        const used = categorySpent(data, b.category, month)
        const pct = Math.round((used / b.amount) * 100)
        return (
          <article key={b.id} className="card grid gap-3">
            <div className="flex justify-between gap-3"><h2 className="flex items-center gap-2"><Icon size={21} aria-hidden />{label}</h2><EditButton name={label} onClick={() => setEdit(b)} /></div>
            <Meter value={used} max={b.amount} color={pct > 100 ? 'var(--danger)' : 'var(--self)'} label={`Anggaran ${label} terpakai`} />
            <p className="num text-[15px]"><b>{rp(used)}</b> dari {rp(b.amount)} ({pct}%)</p>
            <p className={`text-[15px] ${pct > 100 ? 'font-bold text-danger' : 'text-muted'}`}>{pct > 100 ? `Lewat ${rp(used - b.amount)}` : pct >= 80 ? `Hampir habis, sisa ${rp(b.amount - used)}` : `Masih aman, sisa ${rp(b.amount - used)}`}</p>
          </article>
        )
      })}</div> : <Empty>Pasang batas untuk kategori yang paling sering jebol. Nanti kamu diingatkan saat hampir habis.</Empty>}
      {edit && <BudgetForm item={edit === 'new' ? undefined : edit} free={free} onClose={() => setEdit(null)} />}
    </Page>
  )
}
function BudgetForm({ item, free, onClose }: { item?: Budget; free: typeof expenseCategories; onClose(): void }) {
  const { insert, update, remove } = useStore()
  const [cat, setCat] = useState(item?.category ?? free[0]?.id ?? '')
  const [amount, setAmount] = useState(item?.amount ?? 0)
  return (
    <Sheet title={item ? `Anggaran ${category(item.category).label}` : 'Tambah batas'} onClose={onClose}>
      <SheetForm onDone={onClose} disabled={!amount} onSave={() => (item ? update('budgets', item.id, { amount }) : insert('budgets', { category: cat, amount }))} onDelete={item && (() => remove('budgets', item.id))}>
        {!item && <label className="field">Kategori<select className="input" value={cat} onChange={e => setCat(e.target.value)}>{free.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>}
        <MoneyInput label="Batas per bulan" value={amount} onChange={setAmount} />
      </SheetForm>
    </Sheet>
  )
}

export function Goals() {
  const { data } = useStore()
  const [edit, setEdit] = useState<Goal | 'new' | null>(null)
  const [save, setSave] = useState<Partial<Transaction> | null>(null)
  const today = isoDate()
  return (
    <Page>
      <PageHead title="Tabungan"><AddButton onClick={() => setEdit('new')}>Buat target</AddButton></PageHead>
      {data.goals.length ? <div className={grid}>{data.goals.map(g => {
        const saved = goalSaved(data, g.id)
        const left = g.target - saved
        const [y, m] = (g.deadline ?? today).split('-').map(Number)
        const [ty, tm] = today.split('-').map(Number)
        const months = Math.max(1, (y - ty) * 12 + m - tm + 1)
        return (
          <article key={g.id} className="card grid gap-3">
            <div className="flex justify-between gap-3"><h2>{g.name}</h2><EditButton name={g.name} onClick={() => setEdit(g)} /></div>
            <p className="num"><b className="text-2xl">{rp(saved)}</b> <span className="text-muted">dari {rp(g.target)}</span></p>
            <Meter value={saved} max={g.target} color="var(--future)" label={`Progres ${g.name}`} />
            <p className="text-[15px] text-muted">{left <= 0 ? 'Target tercapai!' : g.deadline
              ? g.deadline < today ? `Tenggat ${dateShort(g.deadline)} sudah lewat, kurang ${rp(left)}.` : `Sisihkan ${rp(Math.ceil(left / months))} per bulan sampai ${dateShort(g.deadline)}.`
              : `Kurang ${rp(left)} lagi.`}</p>
            <button className="btn btn-soft" onClick={() => setSave({ type: 'saving', goal_id: g.id })}>Nabung atau ambil</button>
          </article>
        )
      })}</div> : <Empty>Mulai dari dana darurat. Uang yang ditabung otomatis dipisah dari uang yang boleh dipakai.</Empty>}
      {edit && <GoalForm item={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {save && <TxForm preset={save} onClose={() => setSave(null)} />}
    </Page>
  )
}
function GoalForm({ item, onClose }: { item?: Goal; onClose(): void }) {
  const { data, insert, update, remove, toast } = useStore()
  const [name, setName] = useState(item?.name ?? '')
  const [target, setTarget] = useState(item?.target ?? 0)
  const [deadline, setDeadline] = useState(item?.deadline ?? '')
  const row = { name: name.trim(), target, deadline: deadline || null }
  const del = async () => {
    if (goalSaved(data, item!.id) !== 0) { toast('Masih ada isinya. Ambil dulu uangnya, baru hapus target ini.'); return false }
    return remove('goals', item!.id)
  }
  return (
    <Sheet title={item ? 'Ubah target' : 'Buat target'} onClose={onClose}>
      <SheetForm onDone={onClose} disabled={!row.name || !target} onSave={() => (item ? update('goals', item.id, row) : insert('goals', row))} onDelete={item && del}>
        <label className="field">Nama target<input className="input" required maxLength={60} placeholder="Misalnya dana darurat" value={name} onChange={e => setName(e.target.value)} /></label>
        <MoneyInput label="Jumlah target" value={target} onChange={setTarget} />
        <label className="field">Tenggat (opsional)<input className="input" type="date" value={deadline} onChange={e => setDeadline(e.target.value)} /></label>
      </SheetForm>
    </Sheet>
  )
}

export function Bills() {
  const { data, insert, remove } = useStore()
  const [edit, setEdit] = useState<Bill | 'new' | null>(null)
  const [busy, setBusy] = useState('')
  const today = isoDate()
  const periods = billPeriods(data, today)
  const toggle = async ({ bill: b, month, paid }: BillPeriod) => {
    setBusy(b.id + month)
    await (paid ? remove('transactions', paid.id) : insert('transactions', {
      type: 'expense', amount: b.amount, category: b.category, note: b.name, date: today,
      dependent_id: b.dependent_id, goal_id: null, bill_id: b.id, bill_period: month,
    }))
    setBusy('')
  }
  return (
    <Page>
      <PageHead title="Tagihan"><AddButton onClick={() => setEdit('new')}>Tambah tagihan</AddButton></PageHead>
      {data.bills.length ? <>
        <p className="mb-5 text-muted">Tandai lunas setelah kamu bayar sendiri. Pengeluarannya langsung tercatat.</p>
        <div className="grid gap-3">{periods.map(p => {
          const { bill: b, month, due, paid } = p
          const late = !paid && due < today
          return (
            <article key={b.id + month} className="card">
              <div className="flex justify-between gap-3">
                <div><h2>{b.name}</h2><p className={`text-[15px] ${late ? 'font-bold text-danger' : 'text-muted'}`}>{paid ? `Lunas ${dateShort(paid.date)}, untuk jatuh tempo ${dateShort(due)}` : late ? `Lewat jatuh tempo ${dateShort(due)}` : `Jatuh tempo ${dateShort(due)}`}</p></div>
                <EditButton name={b.name} onClick={() => setEdit(b)} />
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <b className="num text-xl">{rp(paid?.amount ?? b.amount)}</b>
                <button className={`btn ${paid ? 'btn-soft' : ''}`} disabled={busy === b.id + month} onClick={() => toggle(p)}>{paid ? 'Batalkan lunas' : <><Check size={20} aria-hidden />Tandai lunas</>}</button>
              </div>
            </article>
          )
        })}</div>
      </> : <Empty>Masukkan kos, listrik, atau cicilan supaya uangnya disisihkan dari sisa aman.</Empty>}
      {edit && <BillForm item={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </Page>
  )
}
function BillForm({ item, onClose }: { item?: Bill; onClose(): void }) {
  const { data, insert, update, remove } = useStore()
  const [name, setName] = useState(item?.name ?? '')
  const [amount, setAmount] = useState(item?.amount ?? 0)
  const [day, setDay] = useState(item?.due_day ?? 1)
  const [cat, setCat] = useState(item?.category ?? 'rumah')
  const [dependent, setDependent] = useState(item?.dependent_id ?? '')
  const row = { name: name.trim(), amount, due_day: day, category: cat, dependent_id: dependent || null }
  return (
    <Sheet title={item ? 'Ubah tagihan' : 'Tambah tagihan'} onClose={onClose}>
      <SheetForm onDone={onClose} disabled={!row.name || !amount} onSave={() => (item ? update('bills', item.id, row) : insert('bills', row))} onDelete={item && (() => remove('bills', item.id))}>
        <label className="field">Nama tagihan<input className="input" required maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
        <MoneyInput label="Nominal" value={amount} onChange={setAmount} />
        <div className="grid grid-cols-2 gap-3">
          <label className="field">Tanggal tiap bulan<select className="input" value={day} onChange={e => setDay(Number(e.target.value))}>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
          <label className="field">Kategori<select className="input" value={cat} onChange={e => setCat(e.target.value)}>{expenseCategories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        </div>
        {data.dependents.length > 0 && <label className="field">Buat siapa?<select className="input" value={dependent} onChange={e => setDependent(e.target.value)}><option value="">Diri sendiri / umum</option>{data.dependents.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
      </SheetForm>
    </Sheet>
  )
}
