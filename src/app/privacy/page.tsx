import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: `Kebijakan Privasi · ${SITE.name}` };

export default function PrivacyPage() {
  return (
    <LegalPage title="Kebijakan Privasi">
      <p>
        Kebijakan ini menjelaskan data apa yang dikumpulkan {SITE.name}, untuk apa data itu dipakai, dan pilihan yang kamu
        punya.
      </p>

      <h2>Data yang kami kumpulkan</h2>
      <ul>
        <li><b>Data akun:</b> email, password (disimpan dalam bentuk terenkripsi oleh penyedia autentikasi kami), dan nama channel.</li>
        <li><b>Konten yang kamu unggah:</b> video, thumbnail, judul, deskripsi, komentar, dan laporan.</li>
        <li><b>Aktivitas:</b> suka, langganan, video yang disimpan, dan jumlah tayangan.</li>
        <li><b>Data di perangkatmu:</b> riwayat tontonan, posisi terakhir video, dan pilihan cookie disimpan di browser kamu (localStorage), bukan di server kami.</li>
        <li><b>Data teknis:</b> alamat IP, jenis browser, dan log akses yang dicatat oleh penyedia hosting untuk keamanan.</li>
      </ul>

      <h2>Untuk apa data dipakai</h2>
      <ul>
        <li>Menjalankan layanan: login, upload, menampilkan video, dan fitur sosial.</li>
        <li>Menjaga keamanan dan memoderasi konten yang melanggar aturan.</li>
        <li>Menampilkan iklan agar layanan tetap gratis (lihat bagian Cookie dan iklan).</li>
      </ul>

      <h2>Pihak ketiga</h2>
      <p>Kami memakai layanan pihak ketiga untuk menjalankan situs ini, antara lain:</p>
      <ul>
        <li><b>Supabase:</b> database, autentikasi, dan penyimpanan file.</li>
        <li><b>Vercel:</b> hosting situs.</li>
        <li><b>Bunny.net:</b> penyimpanan dan streaming video.</li>
        <li><b>Jaringan iklan</b> seperti Adsterra, yang menayangkan iklan di situs ini.</li>
      </ul>
      <p>Kami tidak menjual data pribadimu.</p>

      <h2>Cookie dan iklan</h2>
      <p>
        Kami memakai penyimpanan browser yang diperlukan agar situs berfungsi (misalnya sesi login). Situs ini juga
        menampilkan iklan dari jaringan iklan pihak ketiga. Dengan memakai situs ini, kamu memahami bahwa jaringan iklan
        tersebut dapat memakai cookie dan data teknis (seperti alamat IP dan jenis perangkat) untuk menampilkan dan mengukur
        iklan. Kamu bisa membatasinya dengan menghapus atau memblokir cookie pihak ketiga di pengaturan browser, atau memakai
        mode penjelajahan pribadi.
      </p>

      <h2>Hak kamu</h2>
      <ul>
        <li>Mengubah atau menghapus video dan komentarmu kapan saja.</li>
        <li>Meminta salinan atau penghapusan akun dan datamu dengan menghubungi kami.</li>
        <li>Menghapus riwayat tontonan dari halaman Riwayat.</li>
      </ul>

      <h2>Anak-anak</h2>
      <p>Layanan ini tidak ditujukan untuk anak di bawah 13 tahun.</p>

      <h2>Kontak</h2>
      <p>
        Pertanyaan tentang privasi bisa dikirim ke <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
      </p>
    </LegalPage>
  );
}
