-- Tahap 2: like, komentar, langganan, laporan, admin
-- Jalankan setelah schema.sql

create table if not exists public.likes (
  video_id uuid references public.videos(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  created_at timestamptz default now(),
  primary key (video_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  user_name text not null,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz default now()
);
create index if not exists comments_video_idx on public.comments (video_id, created_at desc);

create table if not exists public.subscriptions (
  channel_id uuid references auth.users(id) on delete cascade,
  subscriber_id uuid references auth.users(id) on delete cascade default auth.uid(),
  created_at timestamptz default now(),
  primary key (channel_id, subscriber_id),
  check (channel_id <> subscriber_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  reason text not null check (char_length(reason) between 1 and 500),
  created_at timestamptz default now()
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $fn$
  select exists (select 1 from public.admins where user_id = auth.uid());
$fn$;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.reports enable row level security;
alter table public.admins enable row level security;

grant select on public.likes, public.comments, public.subscriptions to anon, authenticated;
grant insert, delete on public.likes, public.comments, public.subscriptions to authenticated;
grant insert, select, delete on public.reports to authenticated;
grant select on public.admins to authenticated;

create policy "likes dibaca publik" on public.likes for select using (true);
create policy "like sendiri" on public.likes for insert to authenticated with check (auth.uid() = user_id);
create policy "unlike sendiri" on public.likes for delete to authenticated using (auth.uid() = user_id);

create policy "komentar dibaca publik" on public.comments for select using (true);
create policy "komentar sendiri" on public.comments for insert to authenticated with check (auth.uid() = user_id);
create policy "hapus komentar sendiri atau admin" on public.comments for delete to authenticated
  using (auth.uid() = user_id or public.is_admin());

create policy "langganan dibaca publik" on public.subscriptions for select using (true);
create policy "langganan sendiri" on public.subscriptions for insert to authenticated with check (auth.uid() = subscriber_id);
create policy "berhenti langganan sendiri" on public.subscriptions for delete to authenticated using (auth.uid() = subscriber_id);

create policy "kirim laporan" on public.reports for insert to authenticated with check (auth.uid() = user_id);
create policy "admin baca laporan" on public.reports for select to authenticated using (public.is_admin());
create policy "admin hapus laporan" on public.reports for delete to authenticated using (public.is_admin());

create policy "cek status admin sendiri" on public.admins for select to authenticated using (auth.uid() = user_id);

-- Admin boleh menghapus video dan file siapa pun
create policy "admin menghapus video" on public.videos for delete to authenticated using (public.is_admin());
create policy "admin hapus file" on storage.objects for delete to authenticated
  using (bucket_id = 'videos' and public.is_admin());

-- Untuk menjadikan akunmu admin (ganti emailnya):
-- insert into public.admins (user_id) select id from auth.users where email = 'email@kamu.com';
