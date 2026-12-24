import { isoDate } from './format'

export interface Receipt { amount: number | null; date: string | null; category: string; proof: boolean | null }
export interface Reading { text: string; confidence: number }

/** Kata di struk untuk menebak kategori. Pola yang lebih khusus ditaruh lebih dulu. */
const merchants: [RegExp, string][] = [
  [/\bgo-?\s?food\b/i, 'makan'],
  [/\bgrab\s?food\b/i, 'makan'],
  [/\bshopee\s?food\b/i, 'makan'],
  [/\b(kfc|mc\s?donald'?s?|starbucks|solaria|mixue|hokben|richeese|janji jiwa|kopi kenangan|pizza hut|burger king|chatime)\b/i, 'makan'],
  [/\b(warung|rumah makan|resto(ran)?|cafe|kafe|kopi|bakso|sate|ayam|seblak|bakery)\b/i, 'makan'],
  [/\b(pertamina|spbu|gojek|go-?ride|go-?car|grab|maxim|bluebird|transjakarta|kereta api|kai access|mrt jakarta)\b/i, 'transport'],
  [/\b(apotek|apotik|kimia farma|guardian|watsons|halodoc|klinik|rumah sakit|puskesmas)\b/i, 'kesehatan'],
  [/\b(pln|token listrik|pdam)\b/i, 'rumah'],
  [/\b(telkomsel|indosat|im3|xl axiata|smartfren|indihome|by\.?u|paket data)\b/i, 'pulsa'],
  [/\b(cgv|cinepolis|xxi|netflix|spotify|steam|timezone)\b/i, 'hiburan'],
  [/\b(gramedia|spp|uang kuliah)\b/i, 'pendidikan'],
  [/\b(indomaret|alfamart|alfamidi|superindo|super indo|hypermart|transmart|lotte ?mart|tokopedia|shopee|lazada|blibli|tiktok shop|miniso|uniqlo|mr\.? ?diy|lawson|familymart)\b/i, 'belanja'],
]

const months = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des']
const alias: Record<string, string> = { may: 'mei', aug: 'agu', ags: 'agu', oct: 'okt', dec: 'des' }

const strong = /\b(grand total|total\s*(akhir|bayar|pembayaran|dibayar|tagihan|transaksi|transfer)|jumlah\s*(bayar|pembayaran|dibayar|tagihan))\b/i
const weak = /\b(total|jumlah)\b/i
const nominal = /\bnominal\b/i
const count = /\b(item|items|qty|pcs|barang|produk)\b/i
const skip = /\b(sub\s*-?total|tunai|cash|kembali(an)?|change|debit|kredit|diskon|disc(ount)?|potongan|promo|voucher|hemat|cashback|ppn|pajak|tax|dpp|poin|point|saldo|admin|ongkir|ongkos|biaya)\b/i

/** Rapikan salah baca yang umum: T0TAL, 45.0OO, "45. 000". */
const clean = (line: string) => line
  .replace(/\bt[o0]ta[l1i|](?![a-z])/gi, 'total')
  .replace(/(?<=\d[.,]?)[oO]+(?![a-z])/g, s => '0'.repeat(s.length))
  .replace(/(\d)\s?([.,])\s?(?=\d{3}(?!\d))/g, '$1$2')
  .replace(/\s+/g, ' ').trim()

const amounts = (line: string) =>
  [...line.matchAll(/(?<![\d.,:/-])(?:\d{1,3}(?:[.,]\d{3})+|\d{3,9})(?:[.,]\d{2})?(?![\d:/]|[.,-]\d)/g)]
    .map(m => Number(m[0].replace(/[.,]\d{2}$/, '').replace(/\D/g, '')))
    .filter(n => n >= 100 && n < 1e10)

function findAmount(lines: string[]) {
  let best: { rank: number; value: number } | null = null
  const offer = (rank: number, value?: number) => {
    if (value && (!best || rank > best.rank || (rank === best.rank && (rank > 0 || value > best.value)))) best = { rank, value }
  }
  lines.forEach((line, i) => {
    const rank = strong.test(line) ? 3 : skip.test(line) ? -1 : weak.test(line) ? 2 : nominal.test(line) ? 1 : 0
    if (rank < 0) return
    if (rank === 0) { if (/\brp/i.test(line)) offer(0, Math.max(0, ...amounts(line))); return }
    const here = amounts(line).at(-1)
    // E-struk sering menaruh angkanya di baris bawah labelnya.
    const next = lines[i + 1] ?? ''
    const below = !count.test(line) && /^\W*(rp|idr)?[\s.:]*[\d.,]+\W*$/i.test(next) ? amounts(next).at(-1) : undefined
    offer(rank, here ?? below)
  })
  return (best as { value: number } | null)?.value ?? null
}

/** Tunai dikurangi kembalian harus sama dengan total. null kalau struknya tidak memuat keduanya. */
function prove(lines: string[], total: number | null) {
  const last = (word: RegExp) => lines.filter(l => word.test(l)).flatMap(amounts).at(-1)
  const cash = last(/\b(tunai|cash)\b/i), change = last(/\b(kembali(an)?|change)\b/i)
  return total && cash && change ? cash - change === total : null
}

function findDate(text: string, today: string) {
  const found: [number, number, number, number][] = []
  for (const m of text.matchAll(/(?<![\d.,])(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/g)) found.push([m.index, +m[1], +m[2], +m[3]])
  for (const m of text.matchAll(/(?<![\d.,/-])(\d{1,2})\s?[-/.]\s?(\d{1,2})\s?[-/.]\s?(\d{4}|\d{2})(?!\d)/g)) found.push([m.index, +m[3], +m[2], +m[1]])
  for (const m of text.matchAll(/(?<!\d)(\d{1,2})[\s-]*([a-z]{3})[a-z]*[\s,.-]*(\d{4}|\d{2})(?![\d:])/gi)) {
    const name = m[2].toLowerCase()
    found.push([m.index, +m[3], months.indexOf(alias[name] ?? name) + 1, +m[1]])
  }
  const oldest = `${Number(today.slice(0, 4)) - 5}${today.slice(4)}`
  for (const [, y, mo, d] of found.sort((a, b) => a[0] - b[0])) {
    const date = new Date(y < 100 ? 2000 + y : y, mo - 1, d)
    if (date.getMonth() !== mo - 1 || date.getDate() !== d) continue
    const iso = isoDate(date)
    if (iso <= today && iso >= oldest) return iso
  }
  return null
}

export function parseReceipt(text: string, today = isoDate()): Receipt {
  const lines = text.split(/\r?\n/).map(clean).filter(Boolean)
  const all = lines.join('\n')
  let hit: { at: number; category: string } | null = null
  for (const [pattern, category] of merchants) {
    const m = pattern.exec(all)
    if (m && (!hit || m.index < hit.at)) hit = { at: m.index, category }
  }
  const amount = findAmount(lines)
  return { amount, proof: prove(lines, amount), date: findDate(all, today), category: hit?.category ?? 'belanja' }
}

/** Pilih hasil baca terbaik. `sure` kalau nominalnya terbukti, sangat jelas, atau sama di dua kali baca. */
export function pickReceipt(readings: Reading[], today = isoDate()): { receipt: Receipt; sure: boolean } {
  const all = readings.map(r => ({ ...r, receipt: parseReceipt(r.text, today) }))
    .sort((a, b) => Number(b.receipt.proof === true) - Number(a.receipt.proof === true) || b.confidence - a.confidence)
  const good = all.filter(r => r.receipt.amount && r.receipt.proof !== false && r.confidence >= 50)
  const agreed = good.find(r => r.receipt.proof || r.confidence >= 92 || good.some(o => o !== r && o.receipt.amount === r.receipt.amount))
  const best = agreed ?? good[0] ?? all[0]
  // Tanggal boleh diambil dari hasil baca lain kalau di hasil terbaik tidak terbaca.
  const date = best.receipt.date ?? all.find(r => r.receipt.date)?.receipt.date ?? null
  return { receipt: { ...best.receipt, date }, sure: !!agreed }
}
