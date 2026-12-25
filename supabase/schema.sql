-- SandwichBank: jalankan SEKALI di Supabase > SQL Editor.
-- Semua nominal disimpan dalam Rupiah bulat. Setiap baris hanya bisa diakses pemiliknya (RLS).

begin;

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  share_family int not null default 30 check (share_family between 0 and 100),
  share_self int not null default 50 check (share_self between 0 and 100),
  share_future int not null default 20 check (share_future between 0 and 100),
  -- tanggal gajian; null = tidak tentu
  payday int check (payday between 1 and 31),
  check (share_family + share_self + share_future = 100)
);

create table public.dependents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  relation text not null check (char_length(relation) <= 40),
  monthly_limit bigint not null default 0 check (monthly_limit between 0 and 1000000000000),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  target bigint not null check (target between 1 and 1000000000000),
  deadline date,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  amount bigint not null check (amount between 1 and 1000000000000),
  due_day int not null check (due_day between 1 and 31),
  category text not null check (char_length(category) <= 40),
  dependent_id uuid,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (dependent_id, user_id) references public.dependents(id, user_id) on delete set null (dependent_id)
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category text not null check (char_length(category) <= 40),
  amount bigint not null check (amount between 1 and 1000000000000),
  created_at timestamptz not null default now(),
  unique (user_id, category)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'saving')),
  -- nominal minus hanya untuk 'saving': uang diambil lagi dari tabungan
  amount bigint not null check (amount between -1000000000000 and 1000000000000 and amount <> 0 and (amount > 0 or type = 'saving')),
  category text not null check (char_length(category) <= 40),
  note text not null default '' check (char_length(note) <= 200),
  date date not null,
  dependent_id uuid,
  goal_id uuid,
  bill_id uuid,
  bill_period text check (bill_period ~ '^\d{4}-\d{2}$'),
  created_at timestamptz not null default now(),
  unique (bill_id, bill_period),
  foreign key (dependent_id, user_id) references public.dependents(id, user_id) on delete set null (dependent_id),
  foreign key (goal_id, user_id) references public.goals(id, user_id) on delete set null (goal_id),
  foreign key (bill_id, user_id) references public.bills(id, user_id) on delete set null (bill_id)
);

create index transactions_user_date on public.transactions (user_id, date desc);
create index transactions_dependent on public.transactions (dependent_id);
create index transactions_goal on public.transactions (goal_id);
create index dependents_user on public.dependents (user_id);
create index goals_user on public.goals (user_id);
create index bills_user on public.bills (user_id);
create index bills_dependent on public.bills (dependent_id);

do $$
declare t text;
begin
  foreach t in array array['profiles', 'dependents', 'goals', 'bills', 'budgets', 'transactions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "pemilik saja" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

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

commit;
