import { ClipboardPaste, ScanLine } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { parseReceipt, pickReceipt, type Receipt } from '../lib/receipt'

export function ReceiptScan({ onResult }: { onResult(r: Receipt): void }) {
  const file = useRef<HTMLInputElement>(null)
  const job = useRef<AbortController>(undefined)
  const [pasting, setPasting] = useState(false)
  const [text, setText] = useState('')
  const [pct, setPct] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  useEffect(() => () => job.current?.abort(), [])

  const use = (r: Receipt, sure: boolean) => {
    if (!r.amount && !r.date) return setMessage('Struknya belum terbaca. Foto lagi dari dekat, tegak, dan terang, atau tempel teksnya.')
    onResult(r)
    setPasting(false)
    setText('')
    const missing = [!r.amount && 'nominal', !r.date && 'tanggal'].filter(Boolean).join(' dan ')
    setMessage(missing ? `Sebagian terisi, tapi ${missing} belum terbaca. Isi sendiri, ya.` : !sure ? 'Terisi, tapi ada angka yang mungkin salah baca. Cocokkan nominalnya dengan struk.' : 'Sudah terisi dari struk. Cek dulu sebelum disimpan.')
  }
  const scan = async (image: File) => {
    const ctl = job.current = new AbortController()
    setPasting(false)
    setMessage('')
    setPct(0)
    try {
      const { readImage } = await import('../lib/ocr')
      const readings = await readImage(image, r => { const { receipt, sure } = pickReceipt(r); return { sure, found: !!(receipt.amount || receipt.date) } }, setPct, ctl.signal)
      const { receipt, sure } = pickReceipt(readings)
      if (!ctl.signal.aborted) use(receipt, sure)
    } catch (e) {
      if (ctl.signal.aborted) return
      console.error(e)
      setMessage(navigator.onLine ? 'Gambar ini gagal dibaca. Coba foto lain (JPG atau PNG), atau tempel teksnya.' : 'Scan pertama butuh internet. Sambungkan dulu, lalu coba lagi.')
    }
    if (!ctl.signal.aborted) setPct(null)
  }
  const cancel = () => { job.current?.abort(); setPct(null) }

  return (
    <div className="card grid gap-3 !p-3">
      <input ref={file} type="file" accept="image/*" hidden aria-label="Foto struk"
        onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) scan(f) }} />
      {pct === null ? (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="chip justify-center bg-bg font-semibold" onClick={() => file.current!.click()}><ScanLine size={18} aria-hidden />Scan struk</button>
          <button type="button" className="chip justify-center bg-bg font-semibold" aria-expanded={pasting} onClick={() => setPasting(!pasting)}><ClipboardPaste size={18} aria-hidden />Tempel teks</button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p className="num text-[15px] font-semibold">{pct ? `Membaca struk… ${pct}%` : 'Menyiapkan pembaca struk…'}</p>
          <button type="button" className="chip bg-bg" onClick={cancel}>Batal</button>
        </div>
      )}
      {pasting && pct === null && (
        <div className="grid gap-2">
          <label className="field">Teks struk
            <textarea className="input !py-2.5" rows={5} maxLength={10000} autoFocus value={text} onChange={e => setText(e.target.value)} placeholder="Salin teks dari e-struk, Google Lens, atau Teks Langsung di iPhone" />
          </label>
          <button type="button" className="btn btn-soft" disabled={!text.trim()} onClick={() => { const r = parseReceipt(text); use(r, r.proof !== false) }}>Isi dari teks</button>
        </div>
      )}
      <p role="status" className="text-sm text-muted">{message || 'Struk dibaca di perangkatmu dan fotonya tidak disimpan.'}</p>
    </div>
  )
}
