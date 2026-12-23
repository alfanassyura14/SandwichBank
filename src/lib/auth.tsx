import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { clearDemo, supabase } from './repo'

interface Auth {
  ready: boolean; session: Session | null; demo: boolean; recovery: boolean
  startDemo(): void; signOut(): Promise<void>; endRecovery(): void
}
const Ctx = createContext<Auth>(null!)
export const useAuth = () => useContext(Ctx)
const FLAG = 'sandwichbank-demo-on'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!supabase)
  const [demo, setDemo] = useState(() => localStorage.getItem(FLAG) === '1')
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      setSession(s)
      setReady(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return (
    <Ctx value={{
      ready, session, recovery, demo: demo && !session,
      startDemo() { localStorage.setItem(FLAG, '1'); setDemo(true) },
      endRecovery: () => setRecovery(false),
      async signOut() {
        if (session) {
          // 'local': perangkat lain tetap login, dan tetap berhasil saat offline
          await supabase?.auth.signOut({ scope: 'local' })
        } else clearDemo()
        localStorage.removeItem(FLAG)
        setDemo(false)
      },
    }}>{children}</Ctx>
  )
}

export function authMessage(e: { code?: string; message: string }) {
  const known: Record<string, string> = {
    invalid_credentials: 'Email atau password salah.',
    email_not_confirmed: 'Email belum dikonfirmasi. Cek inbox atau folder spam kamu.',
    user_already_exists: 'Email ini sudah terdaftar. Coba masuk.',
    weak_password: 'Password terlalu lemah. Pakai minimal 8 karakter.',
    over_email_send_rate_limit: 'Terlalu banyak email terkirim. Tunggu sebentar, lalu coba lagi.',
    same_password: 'Password baru harus beda dari yang lama.',
    email_address_invalid: 'Alamat email tidak valid.',
  }
  return known[e.code ?? ''] ?? `Gagal: ${e.message}`
}
