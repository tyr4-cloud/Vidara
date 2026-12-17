-- Video dari link/embed: diputar dari situs asalnya, tidak disimpan di Bunny

alter table public.videos add column if not exists source text not null default 'upload'
  check (source in ('upload', 'embed', 'file'));
alter table public.videos add column if not exists embed_url text;
alter table public.videos add column if not exists provider text;
alter table public.videos add column if not exists embed_aspect text not null default '16/9'
  check (embed_aspect in ('16/9', '9/16', '1/1', '4/5'));
