import { Banknote, Bus, CreditCard, Ellipsis, Gamepad2, Gift, GraduationCap, HeartHandshake, House, Laptop, PiggyBank, Pill, ShoppingBag, Smartphone, Users, Utensils, type LucideIcon } from 'lucide-react'

interface Category { id: string; label: string; icon: LucideIcon }
export const expenseCategories: Category[] = [
  { id: 'makan', label: 'Makan & jajan', icon: Utensils },
  { id: 'transport', label: 'Transport', icon: Bus },
  { id: 'keluarga', label: 'Keluarga', icon: HeartHandshake },
  { id: 'rumah', label: 'Kos & rumah', icon: House },
  { id: 'pulsa', label: 'Pulsa & internet', icon: Smartphone },
  { id: 'belanja', label: 'Belanja', icon: ShoppingBag },
  { id: 'hiburan', label: 'Hiburan', icon: Gamepad2 },
  { id: 'kesehatan', label: 'Kesehatan', icon: Pill },
  { id: 'pendidikan', label: 'Pendidikan', icon: GraduationCap },
  { id: 'cicilan', label: 'Cicilan', icon: CreditCard },
  { id: 'lainnya', label: 'Lainnya', icon: Ellipsis },
]
export const incomeCategories: Category[] = [
  { id: 'gaji', label: 'Gaji', icon: Banknote },
  { id: 'freelance', label: 'Freelance', icon: Laptop },
  { id: 'bonus', label: 'Bonus & THR', icon: Gift },
  { id: 'pemberian', label: 'Pemberian', icon: Users },
  { id: 'lainnya', label: 'Lainnya', icon: Ellipsis },
]
const saving: Category = { id: 'tabungan', label: 'Tabungan', icon: PiggyBank }
export const category = (id: string): Category =>
  [...expenseCategories, ...incomeCategories, saving].find(c => c.id === id) ?? { id, label: id, icon: Ellipsis }
