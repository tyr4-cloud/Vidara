-- Akun tag: profil buatan admin (bukan akun login) yang bisa di-@tag di deskripsi video

create table if not exists public.people (
  slug text primary key check (slug ~ '^[a-z0-9_]{2,30}$'),
  name text not null check (char_length(name) between 1 and 60),
  bio text not null default '' check (char_length(bio) <= 2000),
  avatar_url text,
  created_at timestamptz default now()
);

alter table public.people enable row level security;
grant select on public.people to anon, authenticated;
grant insert, update, delete on public.people to authenticated;

create policy "akun tag dibaca publik" on public.people for select using (true);
create policy "admin membuat akun tag" on public.people for insert to authenticated with check (public.is_admin());
create policy "admin mengubah akun tag" on public.people for update to authenticated using (public.is_admin());
create policy "admin menghapus akun tag" on public.people for delete to authenticated using (public.is_admin());

-- Foto profil akun tag disimpan di folder people/ pada bucket videos, khusus admin
create policy "admin upload foto akun tag" on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = 'people' and public.is_admin());
create policy "admin hapus foto akun tag" on storage.objects for delete to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = 'people' and public.is_admin());
