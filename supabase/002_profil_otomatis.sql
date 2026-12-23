-- Untuk database yang sudah menjalankan schema.sql versi lama. Aman dijalankan lebih dari sekali.
-- Proyek baru cukup menjalankan schema.sql.

begin;

-- Profil dibuat otomatis saat akun terdaftar. Nama dipotong 60 huruf supaya tidak melanggar
-- batas kolom, karena error di sini akan menggagalkan pendaftaran.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (user_id, name)
  values (new.id, left(trim(coalesce(new.raw_user_meta_data ->> 'name', '')), 60))
  on conflict (user_id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Buatkan profil untuk akun lama yang belum punya. Profil yang sudah ada tidak diubah.
insert into public.profiles (user_id, name)
select id, left(trim(coalesce(raw_user_meta_data ->> 'name', '')), 60) from auth.users
on conflict (user_id) do nothing;

commit;
