-- Untuk database yang sudah berjalan. Aman dijalankan lebih dari sekali.
-- Jalankan SEBELUM versi aplikasi yang baru di-deploy. Proyek baru cukup menjalankan schema.sql.

-- Tanggal gajian; null = tidak tentu, hitungan mengikuti bulan kalender.
alter table public.profiles add column if not exists payday int check (payday between 1 and 31);
notify pgrst, 'reload schema';
