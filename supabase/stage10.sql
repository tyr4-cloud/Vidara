-- Album foto: postingan berisi 1–20 foto, dengan aktor seperti video

create table if not exists public.photo_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null default 'Lainnya',
  cover_url text,
  photo_count integer not null default 0,
  views bigint not null default 0,
  hidden boolean not null default false,
  owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  channel_name text not null,
  created_at timestamptz default now()
);
create index if not exists photo_posts_created_idx on public.photo_posts (created_at desc);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.photo_posts(id) on delete cascade,
  url text not null,
  thumb_url text,
  width integer,
  height integer,
  size_bytes bigint,
  position integer not null default 0
);
create index if not exists photos_post_idx on public.photos (post_id, position);

create table if not exists public.photo_people (
  post_id uuid references public.photo_posts(id) on delete cascade,
  person_slug text references public.people(slug) on delete cascade,
  created_at timestamptz default now(),
  primary key (post_id, person_slug)
);
create index if not exists photo_people_person_idx on public.photo_people (person_slug);

alter table public.photo_posts enable row level security;
alter table public.photos enable row level security;
alter table public.photo_people enable row level security;

grant select on public.photo_posts, public.photos, public.photo_people to anon, authenticated;
grant insert, update, delete on public.photo_posts, public.photos to authenticated;
grant insert, delete on public.photo_people to authenticated;

create policy "album dibaca publik" on public.photo_posts for select
  using (not hidden or auth.uid() = owner_id or public.is_admin());
create policy "pemilik membuat album" on public.photo_posts for insert to authenticated with check (auth.uid() = owner_id);
create policy "pemilik atau admin mengubah album" on public.photo_posts for update to authenticated
  using (auth.uid() = owner_id or public.is_admin());
create policy "pemilik atau admin menghapus album" on public.photo_posts for delete to authenticated
  using (auth.uid() = owner_id or public.is_admin());

create policy "foto dibaca publik" on public.photos for select using (true);
create policy "pemilik menambah foto" on public.photos for insert to authenticated
  with check (exists (select 1 from public.photo_posts p where p.id = post_id and p.owner_id = auth.uid()));
create policy "pemilik atau admin menghapus foto" on public.photos for delete to authenticated
  using (public.is_admin() or exists (select 1 from public.photo_posts p where p.id = post_id and p.owner_id = auth.uid()));

create policy "aktor album dibaca publik" on public.photo_people for select using (true);
create policy "pemilik menambah aktor album" on public.photo_people for insert to authenticated
  with check (public.is_admin() or exists (select 1 from public.photo_posts p where p.id = post_id and p.owner_id = auth.uid()));
create policy "pemilik menghapus aktor album" on public.photo_people for delete to authenticated
  using (public.is_admin() or exists (select 1 from public.photo_posts p where p.id = post_id and p.owner_id = auth.uid()));

create or replace function public.increment_photo_views(pid uuid)
returns void language sql security definer set search_path = public as $fn$
  update public.photo_posts set views = views + 1 where id = pid;
$fn$;
grant execute on function public.increment_photo_views(uuid) to anon, authenticated;
