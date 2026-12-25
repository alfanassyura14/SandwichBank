import { useState } from 'react'
import { Link } from 'react-router'
import { TrendChart } from '../components/charts'
import { Sandwich } from '../components/Sandwich'
import { TxForm } from '../components/TxForm'
import { TxRow } from '../components/TxRow'
import { Empty } from '../components/ui'
import { billPeriods, categorySpent, inMonth, layers, safeToSpend, totals, trend } from '../lib/calc'
import { category } from '../lib/categories'
import { useStore } from '../lib/data'
import { dateShort, isoDate, monthOf, rp, rpShort } from '../lib/format'
import type { Transaction } from '../lib/types'

const more = 'inline-flex min-h-11 items-center text-[15px] font-semibold underline underline-offset-4'

export default function Dashboard() {
  const { data } = useStore()
  const [edit, setEdit] = useState<Transaction | null>(null)
  const today = isoDate()
  const month = monthOf(today)
  const s = safeToSpend(data, today)
  const t = totals(inMonth(data, month))
  const l = layers(data, month)
  const { profile } = data
  const target = { family: profile.share_family, self: profile.share_self, future: profile.share_future }
  const spent = l.family + l.self + l.future > 0
  const recent = data.transactions.map((tx, i) => ({ tx, i })).sort((a, b) => b.tx.date.localeCompare(a.tx.date) || b.i - a.i).slice(0, 5).map(r => r.tx)
  const bills = billPeriods(data, today).filter(p => !p.paid).slice(0, 3)
  const tight = data.budgets.map(b => ({ ...b, used: categorySpent(data, b.category, month) })).filter(b => b.used >= b.amount * 0.8)

  return (
    <>
      <section className="bg-mustard text-on-mustard">
        <div className="mx-auto grid max-w-5xl items-center gap-7 px-5 pt-6 pb-9 md:grid-cols-2 md:gap-12 lg:px-8 lg:py-10">
          <div>
            <p className="mb-4 font-semibold">Hai{profile.name && `, ${profile.name}`}!</p>
            <p>{s.safe >= 0 ? 'Aman dipakai hari ini' : `Uangmu kurang buat kewajiban ${profile.payday ? 'sampai gajian' : 'bulan ini'}`}</p>
            <h1 className="num !text-5xl">{s.safe >= 0 ? rp(s.perDay) : rp(-s.safe)}</h1>
            <p className="mt-2 text-[15px]">{s.safe >= 0 ? `Sisa aman ${rp(s.safe)} untuk ${s.daysLeft} hari${profile.payday ? `, sampai gajian ${dateShort(s.nextPay)}` : ' lagi'}.` : 'Cek lagi tagihan atau jatah keluarga yang bisa ditunda.'}</p>
            <dl className="num mt-5 grid gap-1.5 text-[15px]">
              {[['Uang di tangan', s.balance], [profile.payday ? 'Tagihan sebelum gajian' : 'Tagihan belum dibayar', 0 - s.bills], ['Jatah keluarga belum terkirim', 0 - s.family]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-t border-current/20 pt-1.5"><dt>{k}</dt><dd className="font-bold">{rp(Number(v))}</dd></div>
              ))}
            </dl>
          </div>
          <div>
            <Sandwich amounts={spent ? l : target} target={spent ? target : undefined} />
            <p className="mt-3 text-center text-sm">{spent ? 'Porsi uang yang sudah terpakai bulan ini' : 'Ini target porsimu. Catat pengeluaran buat mulai mengisinya.'}</p>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-5xl gap-8 px-5 pt-7 md:grid-cols-2 lg:px-8">
        <section>
          <h2 className="mb-3">Arus uang 6 bulan</h2>
          <div className="card"><TrendChart rows={trend(data, month)} /></div>
        </section>
        <div className="grid content-start gap-8">
          {tight.length > 0 && (
            <section>
              <h2 className="mb-2">Anggaran mepet</h2>
              <ul>{tight.map(b => (
                <li key={b.id} className="flex justify-between gap-3 border-b border-line py-2.5"><span>{category(b.category).label}</span>
                  <b className={b.used > b.amount ? 'text-danger' : ''}>{b.used > b.amount ? `Lewat ${rpShort(b.used - b.amount)}` : `Sisa ${rpShort(b.amount - b.used)}`}</b></li>
              ))}</ul>
              <Link className={more} to="/anggaran">Lihat anggaran</Link>
            </section>
          )}
          <section>
            <h2 className="mb-2">Tagihan berikutnya</h2>
            {bills.length ? <ul>{bills.map(({ bill: b, month, due }) => {
              return <li key={b.id + month} className="flex items-center justify-between gap-3 border-b border-line py-2.5"><span>{b.name}<span className={`block text-sm ${due < today ? 'font-bold text-danger' : 'text-muted'}`}>{due < today ? 'Lewat jatuh tempo, ' : ''}{dateShort(due)}</span></span><b className="num">{rp(b.amount)}</b></li>
            })}</ul> : <p className="text-muted">{data.bills.length ? 'Semua tagihan sudah lunas.' : 'Belum ada tagihan rutin.'}</p>}
            <Link className={more} to="/tagihan">Kelola tagihan</Link>
          </section>
        </div>
        <section className="md:col-span-2">
          <div className="flex items-center justify-between"><h2>Catatan terakhir</h2><Link className={more} to="/transaksi">Lihat semua</Link></div>
          <p className="mb-2 text-sm text-muted">Bulan ini masuk {rp(t.income)}, keluar {rp(t.expense)}, ditabung {rp(t.saving)}.</p>
          {recent.length ? recent.map(tx => <TxRow key={tx.id} tx={tx} showDate onClick={() => setEdit(tx)} />)
            : <Empty>Belum ada catatan. Mulai dari gaji terakhirmu lewat tombol tambah.</Empty>}
        </section>
      </div>
      {edit && <TxForm tx={edit} onClose={() => setEdit(null)} />}
    </>
  )
}
