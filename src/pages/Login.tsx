import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Sandwich } from '../components/Sandwich'
import { authMessage, useAuth } from '../lib/auth'
import { supabase } from '../lib/repo'

const Frame = ({ children }: { children: ReactNode }) => (
  <main className="min-h-dvh bg-mustard text-on-mustard md:grid md:grid-cols-2">
    <section className="mx-auto grid w-full max-w-md content-center gap-4 px-6 py-6">
      <p className="font-display text-2xl">SandwichBank</p>
      <h1 className="!text-[1.75rem] md:!text-5xl">Bantu keluarga, tetap sisakan buat kamu.</h1>
      <Sandwich small amounts={{ family: 30, self: 50, future: 20 }} />
    </section>
    <section className="grid content-center rounded-t-[28px] bg-bg px-6 py-8 text-ink md:rounded-none"><div className="mx-auto w-full max-w-sm">{children}</div></section>
  </main>
)

type Mode = 'login' | 'signup' | 'forgot'
const copy: Record<Mode, [string, string]> = { login: ['Masuk', 'Masuk'], signup: ['Buat akun', 'Daftar'], forgot: ['Lupa password', 'Kirim link reset'] }

export default function Login() {
  const { startDemo } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const go = (m: Mode) => { setMode(m); setMsg(null) }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setBusy(true); setMsg(null)
    const redirect = window.location.origin
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name: name.trim() }, emailRedirectTo: redirect } })
        if (error) throw error
        if (!data.session) setMsg({ ok: true, text: 'Cek email kamu dan klik link konfirmasinya, lalu masuk.' })
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect })
        if (error) throw error
        setMsg({ ok: true, text: 'Kalau email itu terdaftar, link reset sudah dikirim.' })
      }
    } catch (err) { setMsg({ ok: false, text: authMessage(err as Error) }) }
    setBusy(false)
  }

  return (
    <Frame>
      <h2 className="mb-5 !text-3xl">{copy[mode][0]}</h2>
      {supabase ? (
        <form onSubmit={submit} className="grid gap-4">
          {mode === 'signup' && <label className="field">Nama panggilan<input className="input" autoComplete="nickname" maxLength={60} required value={name} onChange={e => setName(e.target.value)} /></label>}
          <label className="field">Email<input className="input" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
          {mode !== 'forgot' && <label className="field">Password<input className="input" type="password" minLength={mode === 'signup' ? 8 : undefined} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required value={password} onChange={e => setPassword(e.target.value)} /></label>}
          {msg && <p role="alert" className={msg.ok ? 'text-good' : 'text-danger'}>{msg.text}</p>}
          <button className="btn" disabled={busy}>{busy ? 'Sebentar…' : copy[mode][1]}</button>
          <div className="flex flex-wrap justify-between gap-x-4">
            {mode !== 'login' && <button type="button" className="min-h-11 font-semibold underline" onClick={() => go('login')}>Sudah punya akun? Masuk</button>}
            {mode === 'login' && <><button type="button" className="min-h-11 font-semibold underline" onClick={() => go('signup')}>Buat akun</button><button type="button" className="min-h-11 underline" onClick={() => go('forgot')}>Lupa password?</button></>}
          </div>
        </form>
      ) : <p className="mb-4">Login belum aktif karena Supabase belum disambungkan. Kamu tetap bisa mencoba semua fitur lewat demo.</p>}
      <button className={`btn mt-3 w-full ${supabase ? 'btn-soft' : ''}`} onClick={() => { navigate('/'); startDemo() }}>Coba demo tanpa akun</button>
      <p className="mt-5 text-sm text-muted">SandwichBank hanya alat catat. Kami bukan bank dan tidak menyimpan atau memindahkan uangmu.</p>
    </Frame>
  )
}

export function NewPassword() {
  const { endRecovery } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    const { error } = await supabase!.auth.updateUser({ password })
    setBusy(false)
    if (error) setError(authMessage(error)); else endRecovery()
  }
  return (
    <Frame>
      <h2 className="mb-5 !text-3xl">Password baru</h2>
      <form onSubmit={submit} className="grid gap-4">
        <label className="field">Password baru<input className="input" type="password" minLength={8} autoComplete="new-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <button className="btn" disabled={busy}>Simpan password</button>
      </form>
    </Frame>
  )
}
