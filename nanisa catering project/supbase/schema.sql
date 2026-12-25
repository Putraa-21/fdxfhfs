-- ===== Struktur database Nanisa Catering =====
-- Cara pakai: Supabase → SQL Editor → New query → tempel semua isi file ini → Run.
-- PENTING: ganti email di bagian "1. Pemilik" dengan email ibu sebelum menjalankan.

-- 1. Pemilik (hanya email di sini yang boleh mengelola data)
create table if not exists pemilik (email text primary key);
insert into pemilik (email) values ('GANTI-DENGAN-EMAIL-IBU@gmail.com') on conflict do nothing;
alter table pemilik enable row level security;   -- tanpa policy: tidak bisa dibaca lewat API

create or replace function is_owner() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from pemilik where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- 2. Tabel
create table if not exists menu (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(nama) between 1 and 100),
  harga int not null check (harga > 0),
  resep jsonb not null default '[]',
  foto text,
  urutan int not null default 0,
  dibuat timestamptz not null default now()
);
create table if not exists pesanan (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(nama) between 1 and 100),
  wa text not null check (char_length(wa) between 6 and 30),
  alamat text not null check (char_length(alamat) between 1 and 500),
  menu_id uuid references menu(id) on delete set null,
  nama_menu text not null default '',
  harga int not null default 0,
  porsi int not null check (porsi between 1 and 100000),
  tanggal date not null,
  jam text,
  dp int not null default 0 check (dp >= 0),
  status text not null default 'Menunggu' check (status in ('Menunggu','Baru','Ditolak','Terkirim','Batal')),
  dibuat timestamptz not null default now()
);
create table if not exists pengaturan (id int primary key default 1 check (id = 1), logo text);
insert into pengaturan (id) values (1) on conflict do nothing;

-- 3. Pesanan dari pelanggan: nama menu & harga diambil dari tabel menu (tidak bisa dipalsukan),
--    status selalu "Menunggu" dan uang muka 0.
create or replace function atur_pesanan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then
    select nama, harga into new.nama_menu, new.harga from menu where id = new.menu_id;
    if new.nama_menu is null then raise exception 'Menu tidak ditemukan'; end if;
    if new.tanggal < (now() at time zone 'Asia/Jakarta')::date then raise exception 'Tanggal sudah lewat'; end if;
    new.status := 'Menunggu'; new.dp := 0;
  end if;
  return new;
end $$;
drop trigger if exists t_atur_pesanan on pesanan;
create trigger t_atur_pesanan before insert on pesanan for each row execute function atur_pesanan();

-- 4. Hak akses (Row Level Security)
alter table menu enable row level security;
alter table pesanan enable row level security;
alter table pengaturan enable row level security;

create policy "menu dibaca semua"        on menu for select using (true);
create policy "menu dikelola pemilik"    on menu for all using (is_owner()) with check (is_owner());
create policy "pelanggan kirim pesanan"  on pesanan for insert to anon, authenticated with check (true);
create policy "pesanan dikelola pemilik" on pesanan for all using (is_owner()) with check (is_owner());
create policy "pengaturan dibaca semua"  on pengaturan for select using (true);
create policy "pengaturan diubah pemilik" on pengaturan for update using (is_owner()) with check (is_owner());

-- 5. Penyimpanan foto & logo
insert into storage.buckets (id, name, public) values ('nanisa', 'nanisa', true) on conflict (id) do nothing;
create policy "foto dibaca semua"      on storage.objects for select using (bucket_id = 'nanisa');
create policy "foto dikelola pemilik"  on storage.objects for all
  using (bucket_id = 'nanisa' and is_owner()) with check (bucket_id = 'nanisa' and is_owner());