-- Aktor video: menghubungkan video dengan akun tag (people)

create table if not exists public.video_people (
  video_id uuid references public.videos(id) on delete cascade,
  person_slug text references public.people(slug) on delete cascade,
  created_at timestamptz default now(),
  primary key (video_id, person_slug)
);
create index if not exists video_people_person_idx on public.video_people (person_slug);

alter table public.video_people enable row level security;
grant select on public.video_people to anon, authenticated;
grant insert, delete on public.video_people to authenticated;

create policy "aktor dibaca publik" on public.video_people for select using (true);
-- Hanya pemilik video (atau admin) yang boleh mengatur aktornya
create policy "pemilik menambah aktor" on public.video_people for insert to authenticated
  with check (public.is_admin() or exists (select 1 from public.videos v where v.id = video_id and v.owner_id = auth.uid()));
create policy "pemilik menghapus aktor" on public.video_people for delete to authenticated
  using (public.is_admin() or exists (select 1 from public.videos v where v.id = video_id and v.owner_id = auth.uid()));
