-- Fase A: moderasi otomatis
-- Video disembunyikan otomatis saat dilaporkan oleh 3 akun berbeda; admin bisa memulihkan.

alter table public.videos add column if not exists hidden boolean not null default false;

-- Video tersembunyi hanya terlihat oleh pemilik dan admin
drop policy if exists "videos dibaca publik" on public.videos;
create policy "videos dibaca publik" on public.videos
  for select using (not hidden or auth.uid() = owner_id or public.is_admin());

-- Pemilik tidak boleh membuka sendiri video yang disembunyikan
create or replace function public.guard_hidden()
returns trigger language plpgsql set search_path = public as $fn$
begin
  -- Only API callers are restricted; internal triggers run as the function owner.
  if new.hidden is distinct from old.hidden
     and current_user in ('anon', 'authenticated')
     and not public.is_admin() then
    new.hidden := old.hidden;
  end if;
  return new;
end;
$fn$;
drop trigger if exists videos_guard_hidden on public.videos;
create trigger videos_guard_hidden before update on public.videos
  for each row execute function public.guard_hidden();

create or replace function public.auto_hide_reported()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  if (select count(distinct user_id) from public.reports where video_id = new.video_id) >= 3 then
    update public.videos set hidden = true where id = new.video_id;
  end if;
  return new;
end;
$fn$;
drop trigger if exists reports_auto_hide on public.reports;
create trigger reports_auto_hide after insert on public.reports
  for each row execute function public.auto_hide_reported();

-- Satu akun hanya bisa melapor satu video sekali
create unique index if not exists reports_one_per_user on public.reports (video_id, user_id);

-- Admin boleh mengubah status hidden
create policy "admin mengubah video" on public.videos for update to authenticated using (public.is_admin());
