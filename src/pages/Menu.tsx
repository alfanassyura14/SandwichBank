import { ChevronRight, LogOut } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Sandwich } from '../components/Sandwich'
import { links } from '../components/Shell'
import { PageHead } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useStore } from '../lib/data'
import { getTheme, setTheme, type Theme } from '../lib/theme'

export function Menu() {
  return (
    <div className="mx-auto max-w-2xl px-5 pt-6">
      <PageHead title="Menu" />
      <nav aria-label="Menu lainnya">{links.filter(l => l.hint).map(({ to, label, hint, icon: Icon }) => (
        <Link key={to} to={to} className="flex min-h-18 items-center gap-4 border-b border-line py-3">
          <span className="grid size-12 flex-none place-items-center rounded-xl bg-mustard text-on-mustard"><Icon size={22} aria-hidden /></span>
          <span className="flex-1"><b className="block">{label}</b><span className="text-sm text-muted">{hint}</span></span><ChevronRight className="text-muted" aria-hidden />
        </Link>
      ))}</nav>
    </div>
  )
}

export function Settings() {
  const { data, saveProfile, toast } = useStore()
  const { session, demo, signOut } = useAuth()
  const [p, setP] = useState(data.profile)
  const [theme, pick] = useState(getTheme)
  const [busy, setBusy] = useState(false)
  const total = p.share_family + p.share_self + p.share_future
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    if (await saveProfile({ ...p, name: p.name.trim() })) toast('Tersimpan.')
    setBusy(false)
  }
  return (
    <div className="mx-auto max-w-4xl px-5 pt-6 lg:px-8 lg:pt-9">
      <PageHead title="Pengaturan" />
      <form onSubmit={save} className="grid gap-8 md:grid-cols-2">
        <div className="grid content-start gap-5">
          <label className="field">Nama panggilan<input className="input" maxLength={60} value={p.name} onChange={e => setP({ ...p, name: e.target.value })} /></label>
          <label className="field">Kamu gajian tanggal berapa?
            <select className="input" value={p.payday ?? ''} onChange={e => setP({ ...p, payday: Number(e.target.value) || null })}>
              <option value="">Tidak tentu</option>
              {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>Tanggal {i + 1}</option>)}
            </select>
            <span className="text-sm font-normal text-muted">{p.payday
              ? `Sisa aman, tagihan, dan jatah keluarga dihitung sampai gajian berikutnya.${p.payday > 28 ? ' Di bulan yang lebih pendek, dihitung di hari terakhir.' : ''}`
              : 'Sisa aman dihitung sampai akhir bulan.'}</span>
          </label>
          <fieldset className="grid gap-4">
            <legend className="mb-2"><h2>Target porsi sandwich</h2></legend>
            {([['share_family', 'Keluarga', 'family'], ['share_self', 'Diri sendiri', 'self'], ['share_future', 'Masa depan', 'future']] as const).map(([k, label, color]) => (
              <label key={k} className="field"><span className="flex justify-between"><span>{label}</span><span className="num">{p[k]}%</span></span>
                <input type="range" min={0} max={100} step={5} value={p[k]} onChange={e => setP({ ...p, [k]: Number(e.target.value) })} className="h-11 w-full" style={{ accentColor: `var(--${color})` }} /></label>
            ))}
            <p role="status" className={total === 100 ? 'text-muted' : 'font-bold text-danger'}>{total === 100 ? 'Pas, totalnya 100%.' : `Total ${total}%. ${total > 100 ? 'Kurangi' : 'Tambah'} ${Math.abs(100 - total)}% lagi.`}</p>
          </fieldset>
          <button className="btn" disabled={busy || total !== 100}>Simpan</button>
        </div>
        <Sandwich amounts={{ family: p.share_family, self: p.share_self, future: p.share_future }} />
      </form>
      <section className="mt-9"><h2 className="mb-3">Tampilan</h2>
        <div className="flex gap-2" role="group" aria-label="Tema">{([['system', 'Ikuti HP'], ['light', 'Terang'], ['dark', 'Gelap']] as [Theme, string][]).map(([v, label]) => (
          <button key={v} className="chip" aria-pressed={theme === v} onClick={() => { setTheme(v); pick(v) }}>{label}</button>))}</div>
      </section>
      <section className="mt-9"><h2 className="mb-2">Akun</h2>
        <p className="mb-3 break-words text-muted">{demo ? 'Kamu sedang di mode demo. Data contoh dihapus saat keluar.' : session?.user.email}</p>
        <button className="btn btn-soft" onClick={signOut}><LogOut size={20} aria-hidden />{demo ? 'Keluar demo' : 'Keluar'}</button>
      </section>
    </div>
  )
}
