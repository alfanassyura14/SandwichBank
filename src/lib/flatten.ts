/**
 * Ratakan cahaya: tiap titik dibandingkan dengan terang rata-rata di sekitarnya,
 * jadi bayangan dan latar meja menjadi putih dan yang tersisa tulisannya.
 */
export function flatten(gray: Uint8ClampedArray, width: number, height: number, invert = false) {
  const at = (i: number) => (invert ? 255 - gray[i] : gray[i])
  const w1 = width + 1
  const sum = new Float64Array(w1 * (height + 1))
  for (let y = 0; y < height; y++) {
    let row = 0
    for (let x = 0; x < width; x++) {
      row += at(y * width + x)
      sum[(y + 1) * w1 + x + 1] = sum[y * w1 + x + 1] + row
    }
  }
  const r = Math.max(12, Math.round(width / 40))
  const out = new Uint8ClampedArray(gray.length)
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(height, y + r + 1)
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(width, x + r + 1)
      const mean = (sum[y1 * w1 + x1] - sum[y0 * w1 + x1] - sum[y1 * w1 + x0] + sum[y0 * w1 + x0]) / ((x1 - x0) * (y1 - y0))
      out[y * width + x] = ((at(y * width + x) + 8) / (mean + 8) - 0.4) * 420
    }
  }
  return out
}
