# SandwichBank

Catatan uang untuk generasi sandwich: atur porsi buat keluarga, diri sendiri, dan masa depan.
React, Vite, TypeScript, Tailwind CSS, Supabase, Netlify.

## Jalankan di laptop

```
npm install
npm run dev
```

Tanpa Supabase, aplikasi tetap bisa dicoba lewat tombol demo. Data demo hanya tersimpan di browser.
`npm test` menguji hitungan, `npm run build` mengecek tipe dan membuat folder `dist`.

## 1. Supabase

1. Buat proyek baru di dashboard Supabase.
2. Buka **SQL Editor**, tempel seluruh isi `supabase/schema.sql`, lalu **Run**. Cukup sekali.
3. Ambil **Project URL** dan **publishable key** (atau anon key) dari pengaturan API proyek.
4. Isi keduanya di `.env.local`, lalu jalankan ulang `npm run dev`.
5. Buka **Authentication > URL Configuration**, tambahkan `http://localhost:5173` ke Redirect URLs.

Jangan pernah memakai secret key, `service_role`, atau password database di aplikasi ini.
Semua variabel berawalan `VITE_` bisa dilihat pengunjung situs. Publishable key memang aman dipublikasikan
karena data dijaga Row Level Security.

## 2. Netlify

1. Unggah proyek ini ke repositori GitHub. `.env.local` sudah otomatis diabaikan.
2. Di Netlify, pilih **Add new project > Import an existing project**, lalu pilih repositorinya.
   Perintah build dan folder hasil sudah diatur di `netlify.toml`.
3. Sebelum deploy, tambahkan environment variable `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Setelah alamat situs jadi, isi alamat itu sebagai **Site URL** dan **Redirect URL** di Supabase
   (Authentication > URL Configuration). Tanpa ini, link konfirmasi email dan reset password salah arah.

Kalau environment variable diubah, lakukan deploy ulang. Setiap push ke `main` otomatis menayangkan versi baru.

## Sebelum dibuka untuk umum

- Pasang SMTP sendiri di Supabase, karena kuota email bawaannya sangat kecil.
- Cek aturan penggunaan kata "Bank" pada nama produk di Indonesia.

## Scan struk

Foto struk dibaca di perangkat pengguna dengan Tesseract.js, tanpa server dan tanpa API key. File OCR disalin
dari `node_modules` ke `public/ocr` oleh `vite.config.ts`. Total, tanggal, dan nama toko dicari di
`src/lib/receipt.ts`; tambahkan nama toko baru di daftar `merchants`.

## Cara hitung "aman dipakai"

Uang di tangan, dikurangi tagihan bulan ini yang belum lunas, dikurangi jatah keluarga yang belum terkirim,
lalu dibagi sisa hari di bulan ini. Uang yang ditabung sudah tidak dihitung sebagai uang di tangan.
