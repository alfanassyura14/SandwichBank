import type { Worker } from 'tesseract.js'
import { flatten } from './flatten'
import type { Reading } from './receipt'

interface Pass { mode: 'light' | 'dark' | 'plain'; width: number; turn?: 90 | 180 | 270 }

declare const __OCR_PATH__: string

/** Lewat <img> supaya arah foto dari kamera HP (EXIF) selalu diikuti. */
async function load(file: Blob) {
  const img = new Image()
  img.src = URL.createObjectURL(file)
  try { await img.decode() } finally { URL.revokeObjectURL(img.src) }
  return img
}

/** Samakan ukuran, putar, hilangkan warna, dan ratakan cahaya. */
function draw(img: HTMLImageElement, { mode, width, turn }: Pass) {
  const side = turn === 90 || turn === 270
  const w = side ? img.naturalHeight : img.naturalWidth, h = side ? img.naturalWidth : img.naturalHeight
  const scale = Math.min(3, width / w, 4000 / Math.max(w, h), Math.sqrt(7e6 / (w * h)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * scale))
  canvas.height = Math.max(1, Math.round(h * scale))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate(((turn ?? 0) * Math.PI) / 180)
  ctx.scale(scale, scale)
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height)
  let gray = new Uint8ClampedArray(canvas.width * canvas.height)
  for (let i = 0; i < gray.length; i++) gray[i] = 0.3 * px.data[i * 4] + 0.59 * px.data[i * 4 + 1] + 0.11 * px.data[i * 4 + 2]
  if (mode !== 'plain') gray = flatten(gray, canvas.width, canvas.height, mode === 'dark')
  for (let i = 0; i < gray.length; i++) px.data[i * 4] = px.data[i * 4 + 1] = px.data[i * 4 + 2] = gray[i]
  ctx.putImageData(px, 0, 0)
  return canvas
}

/** Baca teks di gambar, diulang dengan cara lain sampai `judge` yakin. Semuanya berjalan di perangkat, gambar tidak dikirim ke mana pun. */
export async function readImage(file: Blob, judge: (r: Reading[]) => { sure: boolean; found: boolean }, onProgress: (pct: number) => void, signal: AbortSignal) {
  const img = await load(file)
  const { createWorker } = await import('tesseract.js')
  signal.throwIfAborted()
  let worker: Worker | undefined
  // Gagal memuat data bahasa hanya dilaporkan lewat errorHandler, jadi harus ikut ditunggu.
  let fail!: (e: unknown) => void
  const failed = new Promise<never>((_, reject) => { fail = reject })
  failed.catch(() => {})
  const abort = () => fail(signal.reason)
  signal.addEventListener('abort', abort)
  const timer = setTimeout(() => fail(new Error('timeout')), 120_000)
  const starting = createWorker('ind', 1, {
    workerPath: `${__OCR_PATH__}/worker.min.js`, corePath: __OCR_PATH__, langPath: __OCR_PATH__, workerBlobURL: false,
    logger: m => { if (m.status === 'recognizing text') onProgress(Math.max(1, Math.round(m.progress * 100))) },
    errorHandler: fail,
  })
  try {
    worker = await Promise.race([starting, failed])
    const readings: Reading[] = []
    const run = async (passes: Pass[]) => {
      for (const pass of passes) {
        const reading = worker!.recognize(draw(img, pass))
        reading.catch(() => {}) // Dibatalkan di tengah jalan bukan kesalahan.
        const { data } = await Promise.race([reading, failed])
        readings.push({ text: data.text, confidence: data.confidence })
        if (judge(readings).sure) return true
      }
      return false
    }
    // Ukuran kecil dulu: lebih cepat, dan tekstur meja tidak ikut terbaca sebagai huruf.
    if (await run([{ mode: 'light', width: 1200 }, { mode: 'plain', width: 1800 }])) return readings
    if (judge(readings).found) await run([{ mode: 'light', width: 1800 }, { mode: 'dark', width: 1200 }])
    else {
      // Tidak ada yang terbaca: mungkin mode gelap, atau struknya difoto menyamping.
      if (await run([{ mode: 'dark', width: 1200 }])) return readings
      for (const turn of [90, 270, 180] as const) {
        if (judge(readings).found || await run([{ mode: 'light', width: 1200, turn }])) break
        if (judge(readings).found) await run([{ mode: 'plain', width: 1800, turn }, { mode: 'light', width: 1800, turn }])
      }
    }
    return readings
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', abort)
    if (worker) worker.terminate()
    else starting.then(w => w.terminate(), () => {})
  }
}
