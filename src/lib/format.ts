const full = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', notation: 'compact', maximumFractionDigits: 1 })
export const rp = (n: number) => full.format(n)
export const rpShort = (n: number) => compact.format(n)

const pad = (n: number) => String(n).padStart(2, '0')
/** Tanggal lokal, bukan UTC, supaya transaksi dini hari tidak mundur sehari. */
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const monthOf = (iso: string) => iso.slice(0, 7)
const parse = (iso: string) => { const [y, m, d = 1] = iso.split('-').map(Number); return new Date(y, m - 1, d) }
export const addMonths = (month: string, n: number) => { const d = parse(month); return monthOf(isoDate(new Date(d.getFullYear(), d.getMonth() + n, 1))) }
export const daysInMonth = (month: string) => { const d = parse(month); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() }
/** Selisih hari kalender dari a ke b. */
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86_400_000)
export const monthLabel = (month: string, short = false) => parse(month).toLocaleDateString('id-ID', short ? { month: 'short' } : { month: 'long', year: 'numeric' })
export const dateLabel = (iso: string) => parse(iso).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })
export const dateShort = (iso: string) => parse(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
