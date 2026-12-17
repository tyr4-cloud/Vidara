-- Slot iklan: kode dari jaringan iklan (Adsterra, Monetag, PropellerAds, dll.) diatur admin di /admin

create table if not exists public.ad_slots (
  key text primary key,
  code text not null default '',
  enabled boolean not null default false,
  updated_at timestamptz default now()
);

insert into public.ad_slots (key) values
  ('global'), ('home_banner'), ('watch_below'), ('watch_sidebar'), ('ads_txt')
on conflict (key) do nothing;

alter table public.ad_slots enable row level security;
grant select on public.ad_slots to anon, authenticated;
grant update on public.ad_slots to authenticated;

create policy "slot iklan dibaca publik" on public.ad_slots for select using (true);
create policy "admin mengubah slot iklan" on public.ad_slots for update to authenticated using (public.is_admin());

-- Slot khusus HP (ditambahkan kemudian)
insert into public.ad_slots (key) values ('home_banner_mobile'), ('watch_below_mobile')
on conflict (key) do nothing;
