import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: `Syarat dan Ketentuan · ${SITE.name}` };

export default function TermsPage() {
  return (
    <LegalPage title="Syarat dan Ketentuan">
      <p>Dengan memakai {SITE.name}, kamu setuju dengan syarat berikut.</p>

      <h2>Akun</h2>
      <ul>
        <li>Kamu minimal berusia 13 tahun.</li>
        <li>Kamu bertanggung jawab menjaga keamanan akun dan semua aktivitas di dalamnya.</li>
      </ul>

      <h2>Konten yang kamu unggah</h2>
      <ul>
        <li>Kamu hanya boleh mengunggah konten milikmu sendiri atau yang sudah kamu dapatkan izinnya.</li>
        <li>Hak cipta kontenmu tetap milikmu. Dengan mengunggah, kamu memberi kami izin untuk menyimpan, memproses, dan menampilkan konten tersebut di layanan ini.</li>
        <li>Kamu bisa menghapus kontenmu kapan saja.</li>
      </ul>

      <h2>Konten yang dilarang</h2>
      <ul>
        <li>Konten bajakan atau yang melanggar hak cipta orang lain.</li>
        <li>Pornografi, konten seksual, atau konten seksual yang melibatkan anak.</li>
        <li>Kekerasan ekstrem, terorisme, atau ajakan menyakiti orang lain.</li>
        <li>Ujaran kebencian, perundungan, atau pelecehan.</li>
        <li>Penipuan, spam, malware, atau judi.</li>
        <li>Konten yang melanggar hukum Republik Indonesia.</li>
      </ul>

      <h2>Moderasi</h2>
      <p>
        Pengguna bisa melaporkan video. Video yang dilaporkan oleh beberapa akun berbeda otomatis disembunyikan sambil ditinjau
        admin. Kami berhak menyembunyikan atau menghapus konten, serta menangguhkan akun yang melanggar aturan, tanpa
        pemberitahuan sebelumnya.
      </p>

      <h2>Hak cipta</h2>
      <p>
        Jika karyamu diunggah tanpa izin, ikuti prosedur di halaman <Link href="/copyright">Hak Cipta</Link>.
      </p>

      <h2>Iklan</h2>
      <p>Layanan ini dapat menampilkan iklan, termasuk di sekitar atau sebelum video.</p>

      <h2>Batasan tanggung jawab</h2>
      <p>
        Layanan disediakan &quot;sebagaimana adanya&quot;. Kami tidak menjamin layanan selalu tersedia atau bebas kesalahan,
        dan tidak bertanggung jawab atas konten yang diunggah oleh pengguna.
      </p>

      <h2>Perubahan</h2>
      <p>Syarat ini bisa berubah. Tanggal pembaruan terakhir tercantum di atas.</p>

      <h2>Kontak</h2>
      <p>
        <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
      </p>
    </LegalPage>
  );
}
