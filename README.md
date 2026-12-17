# Vidara

Situs video bergaya glass UI (ungu-biru): upload, tonton, dan cari video.

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Tanpa Supabase, situs berjalan dalam **mode demo** dengan video contoh.

## Menyambungkan Supabase (login dan upload)

1. Buat project gratis di https://supabase.com
2. Buka **SQL Editor**, paste isi `supabase/schema.sql`, lalu klik **Run**
3. Buka **Project Settings → API**, salin `Project URL` dan `anon public key`
4. Salin `.env.local.example` menjadi `.env.local`, lalu isi kedua nilai tersebut
5. Jalankan ulang `npm run dev`

## Fitur tahap 1

- Beranda: grid video, filter kategori, pencarian, trending
- Player custom: kecepatan, PiP, layar penuh, shortcut keyboard, lanjut dari posisi terakhir, autoplay video berikutnya, dukungan HLS (.m3u8)
- Upload: drag and drop, batas 50 MB, thumbnail opsional
- Login dan daftar (email + password)
- Riwayat tontonan (tersimpan di browser)

## Fitur tahap 2

Jalankan `supabase/stage2.sql` di SQL Editor setelah `schema.sql`.

- Like, komentar, dan langganan tersimpan di database
- Halaman channel (`/channel/<id>`, atau `/channel/me` untuk channel sendiri) dan feed langganan
- Laporan video dengan alasan, panel admin (`/admin`) untuk mengabaikan laporan atau menghapus video
- Pemilik video bisa menghapus videonya sendiri
- Pencarian di HP

Menjadikan akun sebagai admin (jalankan di SQL Editor, ganti emailnya):

```sql
insert into public.admins (user_id) select id from auth.users where email = 'email@kamu.com';
```

## Fitur tahap 3

Jalankan `supabase/stage3.sql` di SQL Editor setelah `stage2.sql`.

- Studio (`/studio`): statistik, edit judul/deskripsi/kategori/thumbnail, hapus video
- Tonton nanti (`/watch-later`): tombol Simpan di halaman tonton
- Preview gambar saat kursor di atas progress bar player

## Fase A: siap online

Jalankan `supabase/stage4.sql` setelah `stage3.sql`.

- Halaman Tentang, Kontak, Privasi, Syarat, dan Hak Cipta, plus footer
- Banner persetujuan cookie (pilihan tersimpan di `vidara:consent`; iklan nanti hanya dipersonalisasi bila "Terima semua")
- Video otomatis disembunyikan setelah dilaporkan 3 akun berbeda; admin bisa menampilkan lagi
- Satu akun hanya bisa melaporkan satu video sekali

Sebelum rilis, ubah `src/lib/site.ts` (email kontak dan tanggal kebijakan).

## Kategori (dikelola admin)

Jalankan `supabase/stage5.sql` lalu `supabase/stage6.sql`. Admin bisa menambah, mengganti nama, mengurutkan, dan menghapus
kategori di `/admin` → tab **Kategori**. Mengganti nama ikut memindahkan videonya; menghapus memindahkan videonya ke "Lainnya"
(kategori cadangan yang tidak bisa dihapus). Hanya akun di tabel `admins` yang bisa mengubah; pengunjung lain hanya bisa membaca.

## Berikutnya

Deploy ke Vercel dan pasang domain, lalu pindah penyimpanan video ke Bunny Stream.
