-- Jalankan di Supabase: SQL Editor -> New query -> paste -> Run

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  description text default '',
  video_url text not null,
  thumbnail_url text,
  duration integer default 0,
  views bigint default 0,
  category text default 'Lainnya',
  channel_name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);

create index if not exists videos_created_idx on public.videos (created_at desc);

alter table public.videos enable row level security;

-- Project Supabase baru tidak otomatis memberi akses tabel ke API; RLS di bawah tetap membatasi
grant select on public.videos to anon, authenticated;
grant insert, update, delete on public.videos to authenticated;

-- Semua orang boleh menonton
create policy "videos dibaca publik" on public.videos
  for select using (true);

-- Hanya pemilik yang boleh menambah, mengubah, dan menghapus videonya
create policy "pemilik menambah" on public.videos
  for insert with check (auth.uid() = owner_id);
create policy "pemilik mengubah" on public.videos
  for update using (auth.uid() = owner_id);
create policy "pemilik menghapus" on public.videos
  for delete using (auth.uid() = owner_id);

-- Hitung views tanpa membuka izin update ke publik
create or replace function public.increment_views(vid uuid)
returns void language sql security definer set search_path = public as $$
  update public.videos set views = views + 1 where id = vid;
$$;
grant execute on function public.increment_views(uuid) to anon, authenticated;

-- Storage bucket "videos" (publik untuk dibaca, batas 50 MB)
insert into storage.buckets (id, name, public, file_size_limit)
values ('videos', 'videos', true, 52428800)
on conflict (id) do nothing;

-- User hanya boleh upload ke folder miliknya sendiri: <user_id>/...
create policy "upload ke folder sendiri" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "hapus file sendiri" on storage.objects
  for delete to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
