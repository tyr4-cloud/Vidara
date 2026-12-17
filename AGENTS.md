# Vidara: panduan untuk AI / developer yang melanjutkan

Dokumen ini adalah titik awal. Baca seluruhnya sebelum mengubah kode.
Bahasa antarmuka situs: **Indonesia**. Pemilik proyek berkomunikasi dalam bahasa Indonesia.

## Ringkasan

Vidara adalah situs berbagi video & foto (mirip YouTube) dengan:
upload video (Bunny Stream), album foto, video dari link/embed situs lain, channel, like, komentar,
langganan, tonton nanti, riwayat, aktor (profil buatan admin), kategori yang diatur admin,
moderasi (lapor + sembunyikan otomatis), panel admin, dan slot iklan (Adsterra, dll.).

- Produksi: https://vidara-tau.vercel.app (Vercel, team `io-9050`, project `vidara`)
- Database/auth/storage: Supabase project `LUZTAV` (ref `gwtckznjtntzedkacmrk`)
- Video: Bunny Stream library `vidara` (ID `844717`, region utama Frankfurt + replika Singapore)
- Admin saat ini: akun pemilik (lihat tabel `public.admins`)

## Stack

| Bagian | Teknologi |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS 3, token warna di `src/app/globals.css` (`--bg`, `--surface`, `--fg`, `--accent`, …) |
| Ikon | `@tabler/icons-react` |
| Data | `@supabase/supabase-js` (dipanggil langsung dari browser; keamanan lewat RLS) |
| Video | Bunny Stream (upload TUS via `tus-js-client`, putar HLS via `hls.js`) |
| Hosting | Vercel |

Hampir semua halaman adalah client component (`"use client"`) yang mengambil data dari Supabase di browser.
Kode server hanya di `src/app/api/**` dan `src/lib/server.ts` (memegang `BUNNY_API_KEY`).

## Menjalankan lokal

```bash
npm install
cp .env.local.example .env.local   # lalu isi nilainya (minta ke pemilik proyek)
npm run dev                        # http://localhost:3000
```

Cek sebelum deploy: `npx tsc --noEmit` dan `npm run lint` (keduanya harus bersih).

## Variabel lingkungan

| Nama | Rahasia? | Dari mana |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | tidak | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | tidak (publik, dilindungi RLS) | Supabase → API Keys → `anon` |
| `NEXT_PUBLIC_BUNNY_LIBRARY_ID` | tidak | Bunny → Stream → library → API |
| `NEXT_PUBLIC_BUNNY_CDN_HOST` | tidak | sama |
| `BUNNY_API_KEY` | **YA**, hanya server | sama. Jangan pernah diberi awalan `NEXT_PUBLIC_` |

Nilai yang sama harus ada di Vercel (Project → Settings → Environment Variables) untuk Production/Preview/Development.
**Jangan** pernah memakai/menyimpan `service_role` key Supabase di proyek ini.

## Deploy

```bash
npx vercel@48.0.0 deploy --prod --scope io-9050
```

(Butuh login Vercel CLI: `npx vercel@48.0.0 login`.) Vercel menolak deploy Next.js yang punya celah keamanan;
jaga `next`, `react`, `react-dom` di versi yang sudah ditambal.

## Database (Supabase)

Skema ada di folder `supabase/`. Untuk database baru, jalankan di SQL Editor **berurutan**:

1. `schema.sql`: tabel `videos`, bucket storage `videos`, fungsi `increment_views`
2. `stage2.sql`: `likes`, `comments`, `subscriptions`, `reports`, `admins`, fungsi `is_admin()`
3. `stage3.sql`: `watch_later`
4. `stage4.sql`: kolom `videos.hidden`, sembunyikan otomatis setelah 3 laporan, satu laporan per akun
5. `stage5.sql`: kolom Bunny: `videos.bunny_guid`, `videos.status`
6. `stage6.sql`: `categories` + fungsi `rename_category`, `delete_category`
7. `stage7.sql`: `people` (aktor) + policy foto profil di storage `people/`
8. `stage8.sql`: `video_people` (aktor di video)
9. `stage9.sql`: `ad_slots` (kode iklan yang diatur admin)
10. `stage10.sql`: album foto: `photo_posts`, `photos`, `photo_people`
11. `stage11.sql`: video dari link: `videos.source`, `embed_url`, `provider`, `embed_aspect`
12. `stage12.sql`: view `people_stats` (jumlah video & views per aktor)

Lalu jadikan akun admin:
```sql
insert into public.admins (user_id) select id from auth.users where email = 'email@pemilik.com';
```

Aturan penting:
- **Setiap tabel baru wajib**: `enable row level security`, `grant` eksplisit ke `anon`/`authenticated`
  (project Supabase baru tidak memberi akses otomatis), dan policy RLS.
- Perubahan hak akses admin selalu lewat `public.is_admin()`.
- Supabase → Authentication → URL Configuration → Site URL = alamat produksi.

## Peta kode

```
src/app/
  page.tsx                 beranda: Populer, Foto terbaru, iklan, tab Kategori|Aktor, pencarian (+urutan)
  watch/[id]/page.tsx      halaman tonton (VideoPlayer / EmbedPlayer), like, langganan, simpan, lapor, komentar, aktor
  photo/[id]/page.tsx      galeri album foto
  upload/page.tsx          upload video (Bunny bila dikonfigurasi, selain itu Supabase Storage ≤50 MB)
  upload/photo/page.tsx    upload album foto (≤20 foto, ≤50 MB/foto, JPG/PNG/WebP/GIF/AVIF)
  upload/link/page.tsx     tambah video dari link/kode embed
  studio/page.tsx          kelola video & album milik sendiri
  admin/page.tsx           tab: laporan, kategori, aktor, iklan
  tag/[slug]/page.tsx      halaman aktor
  channel/[id], photos, history, watch-later, subscriptions, login, about, contact, privacy, terms, copyright
  api/upload/{create,sync,delete}/route.ts   jembatan ke Bunny API (pakai token user Supabase)
  api/embed/resolve/route.ts                 baca link → info embed (oEmbed / meta tag), ada perlindungan SSRF
  ads.txt/route.ts                           isi /ads.txt dari slot iklan `ads_txt`
src/components/  Header, Sidebar, VideoPlayer, EmbedPlayer, VideoCard, PhotoCard, Ads (AdSlot/GlobalAds), *Manager (admin), …
src/lib/
  supabase.ts   klien Supabase (null bila env kosong → mode demo dengan data contoh di mock.ts)
  data.ts       listVideos / getVideo
  social.ts     like, langganan, komentar, laporan, admin, tonton nanti, edit/hapus video
  people.ts     aktor (people), video_people, statistik
  photos.ts     album foto
  embed.ts      parser link platform (YouTube, Vimeo, TikTok, …)
  ads.ts        slot iklan
  server.ts     KHUSUS SERVER: Bunny API + verifikasi user
  upload.ts     upload ke Bunny (TUS) + polling status
  site.ts       nama situs, email kontak, tanggal kebijakan
  theme.ts      tema gelap/terang
```

## Konvensi

- Teks UI bahasa Indonesia, kalimat biasa (bukan Title Case).
- Desain: flat, gelap/terang, aksen merah. Pakai token Tailwind `bg-surface`, `bg-surface-2`, `text-fg`, `text-accent`,
  `bg-fg/5` (overlay). Jangan hardcode warna hex di komponen.
- Kelas komponen umum di `globals.css`: `.glass` (panel), `.btn`, `.btn-pri`, `.field`, `.muted`.
- **Jangan memanggil Supabase langsung di dalam callback `onAuthStateChange`**: bikin klien deadlock.
  Tunda dengan `setTimeout(..., 0)` (lihat `Header.tsx`, `Sidebar.tsx`).
- Iklan di-render di iframe `srcdoc` (`components/Ads.tsx`) supaya skrip `document.write`/`atOptions` jalan.
  Iklan tidak tampil di `/admin`, `/studio`, `/upload*`, `/login`.
- Slot iklan, kategori, dan aktor disimpan di database → admin mengubahnya tanpa deploy.

## Status & yang belum selesai

Sudah jalan di produksi: semua fitur di atas.

Belum / perlu perhatian:
- Email kontak masih contoh (`src/lib/site.ts` → `contactEmail`).
- Belum ada domain sendiri (masih `vidara-tau.vercel.app`).
- Bunny: pemutaran video Bunny sudah terbukti; preview progress bar & hapus-ikut-Bunny belum diuji menyeluruh.
  Masa uji coba Bunny perlu metode pembayaran.
- Album foto belum bisa diedit setelah upload, belum bisa dilaporkan, belum mendukung HEIC.
- Video embed: TikTok/Instagram/Facebook/Twitch belum diuji dengan link nyata.
- Penyimpanan Supabase gratis 1 GB (foto & thumbnail).
- Halaman belum punya judul/deskripsi SEO per video/album (semua memakai metadata di `layout.tsx`).

## Batasan yang disepakati dengan pemilik

- Situs ini **platform umum**. Jangan membangun fitur untuk konten pornografi: pemilik berada di Indonesia
  (UU Pornografi & UU ITE), dan Syarat & Ketentuan situs melarangnya.
- Fitur "dari link" hanya memakai **embed resmi** yang disediakan situs asal. Jangan membuat scraper/pengunduh
  file video dari situs lain.
- Iklan tampil untuk semua pengunjung (pilihan pemilik); Kebijakan Privasi sudah disesuaikan.
