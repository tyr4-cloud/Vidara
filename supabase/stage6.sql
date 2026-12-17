-- Kategori dikelola admin dari panel /admin

create table if not exists public.categories (
  name text primary key check (char_length(name) between 1 and 30),
  position integer not null default 0,
  created_at timestamptz default now()
);

insert into public.categories (name, position) values
  ('Game', 1), ('Musik', 2), ('Tutorial', 3), ('Vlog', 4),
  ('Animasi', 5), ('Film', 6), ('Klip', 7), ('Lainnya', 99)
on conflict (name) do nothing;

alter table public.categories enable row level security;
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

create policy "kategori dibaca publik" on public.categories for select using (true);
create policy "admin menambah kategori" on public.categories for insert to authenticated with check (public.is_admin());
create policy "admin mengubah kategori" on public.categories for update to authenticated using (public.is_admin());
create policy "admin menghapus kategori" on public.categories for delete to authenticated using (public.is_admin());

-- Ganti nama sekaligus memindahkan semua video ke nama baru
create or replace function public.rename_category(old_name text, new_name text)
returns void language plpgsql security definer set search_path = public as $fn$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  if old_name = 'Lainnya' then raise exception 'Kategori Lainnya tidak bisa diganti namanya'; end if;
  update public.categories set name = new_name where name = old_name;
  update public.videos set category = new_name where category = old_name;
end;
$fn$;

-- Hapus kategori; videonya dipindah ke "Lainnya"
create or replace function public.delete_category(cat text)
returns void language plpgsql security definer set search_path = public as $fn$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  if cat = 'Lainnya' then raise exception 'Kategori Lainnya tidak bisa dihapus'; end if;
  update public.videos set category = 'Lainnya' where category = cat;
  delete from public.categories where name = cat;
end;
$fn$;

grant execute on function public.rename_category(text, text) to authenticated;
grant execute on function public.delete_category(text) to authenticated;
