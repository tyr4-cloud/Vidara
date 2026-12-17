-- Statistik aktor untuk beranda: jumlah video publik dan total views
-- security_invoker: hasilnya mengikuti aturan baca masing-masing tabel (video tersembunyi tidak dihitung untuk publik)

create or replace view public.people_stats with (security_invoker = true) as
select
  p.slug,
  p.name,
  p.avatar_url,
  count(v.id)::int as video_count,
  coalesce(sum(v.views), 0)::bigint as total_views
from public.people p
left join public.video_people vp on vp.person_slug = p.slug
left join public.videos v on v.id = vp.video_id and not v.hidden and v.status = 'ready'
group by p.slug, p.name, p.avatar_url;

grant select on public.people_stats to anon, authenticated;
