import { expect, test } from 'vitest'
import { parseReceipt, pickReceipt } from './receipt'

const read = (text: string) => parseReceipt(text, '2026-12-24')

test('struk minimarket: tunai dan kembalian diabaikan', () => {
  expect(read(`INDOMARET
JL. MELATI NO. 12 BANDUNG
NPWP 01.337.994.6-092.000
23.12.26-14:05/2.1.40/T123/BUDI
SUSU UHT 1L      2  18.500   37.000
ROTI TAWAR       1  15.000   15.000
HARGA JUAL :                 52.000
TOTAL ITEM 3
TOTAL :                      52.000
TUNAI :                     100.000
KEMBALI :                    48.000`)).toEqual({ amount: 52000, date: '2026-12-23', category: 'belanja', proof: true })
})
test('total setelah diskon menang atas total biasa', () => {
  expect(read('Alfamart\nTotal 80.000\nTotal Diskon 5.000\nTotal Bayar 75.000\nDebit 75.000').amount).toBe(75000)
})
test('angka di baris bawah label dan nama bulan', () => {
  expect(read('GoFood\nPesanan selesai\n5 Des 2026, 19:20\nSubtotal\nRp40.000\nTotal pembayaran\nRp 48.500\nGoPay')).toEqual({ amount: 48500, date: '2026-12-05', category: 'makan', proof: null })
})
test('QRIS: nominal, admin, lalu total', () => {
  expect(read('Pembayaran Berhasil\nToko Berkah Jaya\n2026-12-20 10:11\nNominal Rp50.000\nBiaya admin Rp2.500\nTotal Rp52.500')).toEqual({ amount: 52500, date: '2026-12-20', category: 'belanja', proof: null })
})
test('format desimal dan salah baca OCR', () => {
  expect(read('T0TAL 45.0OO').amount).toBe(45000)
  expect(read('TOTAL Rp 1.250.000,00').amount).toBe(1250000)
  expect(read('TOTAL 25,000.00').amount).toBe(25000)
  expect(read('Total: 45. 000').amount).toBe(45000)
  expect(read('TOTAL 3 ITEM 45000').amount).toBe(45000)
})
test('tidak menebak kalau tidak yakin', () => {
  expect(read('halo apa kabar 08123456789')).toMatchObject({ amount: null, date: null })
  expect(read('TUNAI 100.000\nKEMBALI 20.000').amount).toBeNull()
  expect(read('Berlaku s/d 31/12/2027\n31/02/2026').date).toBeNull()
})
test('kategori dari nama toko', () => {
  expect(read('APOTEK SEHAT SELALU\nTOTAL 32.000')).toMatchObject({ category: 'kesehatan' })
})
test('tanggal diambil dari hasil baca lain', () => {
  const p = pickReceipt([{ text: 'TOTAL 5.000', confidence: 90 }, { text: '23/12/2026\nTOTAL 5.000', confidence: 60 }], '2026-12-24')
  expect([p.receipt.amount, p.receipt.date]).toEqual([5000, '2026-12-23'])
})
test('hasil baca yang meragukan ditandai atau diganti', () => {
  const pick = (...r: [string, number][]) => { const p = pickReceipt(r.map(([text, confidence]) => ({ text, confidence })), '2026-12-24'); return [p.receipt.amount, p.sure] }
  const wrong = 'TOTAL 711.900\nTUNAI 100.000\nKEMBALI 28.100', right = 'TOTAL 71.900\nTUNAI 100.000\nKEMBALI 28.100'
  expect(pick([wrong, 95])).toEqual([711900, false])
  expect(pick([wrong, 88], [right, 70])).toEqual([71900, true])
  expect(pick(['TOTAL 5.000', 85])).toEqual([5000, false])
  expect(pick(['TOTAL 5.000', 85], ['TOTAL 5.000', 80])).toEqual([5000, true])
  expect(pick(['TOTAL 5.000', 85], ['TOTAL 6.000', 80])).toEqual([5000, false])
  expect(pick(['Total Rp48.500', 94])).toEqual([48500, true])
  expect(pick(['', 0])).toEqual([null, false])
})
