import type { Worker } from 'tesseract.js'
import { flatten } from './flatten'
import type { Reading } from './receipt'

type Mode = 'light' | 'dark' | 'plain'

declare const __OCR_PATH__: string

/** Samakan ukuran, hilangkan warna, dan ratakan cahaya. */
async function prepare(file: Blob) {
  const img = await createImageBitmap(file)
  const { width, height } = img
  let scale = Math.min(3, Math.max(1, 1800 / width))
  scale = Math.min(scale, 4000 / Math.max(width, height), Math.sqrt(7e6 / (width * height)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close()
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const gray = new Uint8ClampedArray(canvas.width * canvas.height)
  let sum = 0
  for (let i = 0; i < gray.length; i++) sum += gray[i] = 0.3 * px.data[i * 4] + 0.59 * px.data[i * 4 + 1] + 0.11 * px.data[i * 4 + 2]
  const draw = (mode: Mode) => {
    const flat = mode === 'plain' ? gray : flatten(gray, canvas.width, canvas.height, mode === 'dark')
    for (let i = 0; i < flat.length; i++) px.data[i * 4] = px.data[i * 4 + 1] = px.data[i * 4 + 2] = flat[i]
    ctx.putImageData(px, 0, 0)
    return canvas
  }
  return { draw, looksDark: sum / gray.length < 100 }
}

/** Baca teks di gambar, diulang dengan cara lain sampai `enough`. Semuanya berjalan di perangkat, gambar tidak dikirim ke mana pun. */
export async function readImage(file: Blob, enough: (r: Reading[]) => boolean, onProgress: (pct: number) => void, signal: AbortSignal) {
  const { draw, looksDark } = await prepare(file)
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
    // Struk di meja gelap bisa terkira mode gelap, jadi kebalikannya tetap dicoba.
    for (const mode of (looksDark ? ['dark', 'light', 'plain'] : ['light', 'plain', 'dark']) as Mode[]) {
      const reading = worker.recognize(draw(mode))
      reading.catch(() => {}) // Dibatalkan di tengah jalan bukan kesalahan.
      const { data } = await Promise.race([reading, failed])
      readings.push({ text: data.text, confidence: data.confidence })
      if (enough(readings)) break
    }
    return readings
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', abort)
    if (worker) worker.terminate()
    else starting.then(w => w.terminate(), () => {})
  }
}
