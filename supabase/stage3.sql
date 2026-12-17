-- Tahap 3: tonton nanti
-- Jalankan setelah stage2.sql

create table if not exists public.watch_later (
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  video_id uuid references public.videos(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, video_id)
);

alter table public.watch_later enable row level security;
grant select, insert, delete on public.watch_later to authenticated;

create policy "tonton nanti milik sendiri" on public.watch_later for select to authenticated using (auth.uid() = user_id);
create policy "simpan tonton nanti" on public.watch_later for insert to authenticated with check (auth.uid() = user_id);
create policy "hapus tonton nanti" on public.watch_later for delete to authenticated using (auth.uid() = user_id);

-- Pemilik boleh mengganti thumbnail lamanya di storage
create policy "update file sendiri" on storage.objects for update to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
