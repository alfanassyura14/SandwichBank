import { ChartColumn, HeartHandshake, House, LayoutGrid, List, PiggyBank, Plus, ReceiptText, Settings, Target } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from '../lib/auth'
import { TxForm } from './TxForm'

export const links = [
  { to: '/', label: 'Beranda', icon: House, hint: '' },
  { to: '/transaksi', label: 'Transaksi', icon: List, hint: '' },
  { to: '/keluarga', label: 'Keluarga', icon: HeartHandshake, hint: '' },
  { to: '/anggaran', label: 'Anggaran', icon: Target, hint: 'Batas belanja per kategori' },
  { to: '/tabungan', label: 'Tabungan', icon: PiggyBank, hint: 'Dana darurat dan target lain' },
  { to: '/tagihan', label: 'Tagihan', icon: ReceiptText, hint: 'Jatuh tempo dan status bayar' },
  { to: '/laporan', label: 'Laporan', icon: ChartColumn, hint: 'Ringkasan bulanan dan CSV' },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings, hint: 'Nama, porsi, tema, dan akun' },
]
const tab = 'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[13px] text-muted aria-[current=page]:font-bold aria-[current=page]:text-ink'

export function Shell() {
  const { demo, signOut } = useAuth()
  const { pathname } = useLocation()
  const [adding, setAdding] = useState(false)
  useEffect(() => { scrollTo(0, 0) }, [pathname])
  const mobile = [links[0], links[1], null, links[2], { to: '/menu', label: 'Menu', icon: LayoutGrid }]
  return (
    <div className="lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-1 bg-mustard p-5 text-on-mustard lg:flex">
        <p className="mb-5 font-display text-2xl">SandwichBank</p>
        <nav aria-label="Menu utama" className="grid gap-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold hover:bg-bg/40 aria-[current=page]:bg-bg aria-[current=page]:text-ink"><Icon size={20} aria-hidden />{label}</NavLink>
          ))}
        </nav>
        <button className="btn mt-auto" onClick={() => setAdding(true)}><Plus aria-hidden />Catat uang</button>
      </aside>
      <div>
        {demo && (
          <p className="flex flex-wrap items-center justify-center gap-x-3 bg-ink px-4 py-1.5 text-center text-sm text-bg">
            Mode demo, datanya cuma contoh.
            <button className="min-h-8 font-bold underline" onClick={signOut}>Keluar demo</button>
          </p>
        )}
        <main className="pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-10"><Outlet /></main>
      </div>
      <nav aria-label="Navigasi bawah" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 items-center border-t border-line bg-bg px-2 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {mobile.map(l => l
          ? <NavLink key={l.to} to={l.to} end className={tab}><l.icon size={22} aria-hidden />{l.label}</NavLink>
          : <button key="add" aria-label="Catat uang" onClick={() => setAdding(true)} className="mx-auto -mt-6 grid size-16 place-items-center rounded-full border-4 border-bg bg-tomato text-on-tomato"><Plus size={30} aria-hidden /></button>)}
      </nav>
      {adding && <TxForm onClose={() => setAdding(false)} />}
    </div>
  )
}
