-- Bunny Stream: video disimpan di Bunny, status diproses sampai encoding selesai

alter table public.videos add column if not exists bunny_guid text unique;
alter table public.videos add column if not exists status text not null default 'ready'
  check (status in ('processing', 'ready', 'failed'));
