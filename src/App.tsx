import { useMemo } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Shell } from './components/Shell'
import { useAuth } from './lib/auth'
import { DataProvider } from './lib/data'
import { demoRepo, supabase, supabaseRepo } from './lib/repo'
import { Bills, Budgets, Family, Goals } from './pages/Plans'
import Dashboard from './pages/Dashboard'
import Login, { NewPassword } from './pages/Login'
import { Menu, Settings } from './pages/Menu'
import Reports from './pages/Reports'
import Transactions from './pages/Transactions'

export default function App() {
  const { ready, session, demo, recovery } = useAuth()
  const userId = session?.user.id
  const name = String(session?.user.user_metadata.name ?? '')
  const repo = useMemo(
    () => (userId && supabase ? supabaseRepo(supabase, userId, name) : demo ? demoRepo() : null),
    [userId, demo, name],
  )
  if (!ready) return null
  if (recovery && session) return <NewPassword />
  if (!repo) return <Login />
  return (
    <DataProvider key={userId ?? 'demo'} repo={repo}>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Dashboard />} />
          <Route path="transaksi" element={<Transactions />} />
          <Route path="keluarga" element={<Family />} />
          <Route path="anggaran" element={<Budgets />} />
          <Route path="tabungan" element={<Goals />} />
          <Route path="tagihan" element={<Bills />} />
          <Route path="laporan" element={<Reports />} />
          <Route path="menu" element={<Menu />} />
          <Route path="pengaturan" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DataProvider>
  )
}
