import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: `Hak Cipta · ${SITE.name}` };

export default function CopyrightPage() {
  return (
    <LegalPage title="Kebijakan Hak Cipta">
      <p>
        {SITE.name} menghormati hak cipta. Kami tidak mengizinkan pengunggahan konten tanpa izin pemiliknya dan akan menurunkan
        konten yang terbukti melanggar.
      </p>

      <h2>Cara melaporkan pelanggaran</h2>
      <p>
        Kirim email ke <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a> dengan subjek
        &quot;Laporan Hak Cipta&quot;, berisi:
      </p>
      <ul>
        <li>Nama lengkap dan kontak kamu (atau kuasa hukum pemilik hak).</li>
        <li>Penjelasan karya yang dilanggar, beserta bukti kepemilikan jika ada.</li>
        <li>Link video di {SITE.name} yang melanggar.</li>
        <li>Pernyataan bahwa informasi yang kamu berikan benar dan kamu berhak bertindak atas nama pemilik hak cipta.</li>
      </ul>
      <p>Kamu juga bisa memakai tombol lapor (ikon bendera) di halaman video untuk laporan cepat.</p>

      <h2>Yang kami lakukan</h2>
      <ul>
        <li>Meninjau laporan dan menurunkan konten yang terbukti melanggar.</li>
        <li>Memberi tahu pengunggah bahwa kontennya diturunkan.</li>
        <li>Menangguhkan akun yang berulang kali melanggar.</li>
      </ul>

      <h2>Keberatan</h2>
      <p>
        Jika kontenmu diturunkan dan kamu yakin itu keliru (misalnya kamu pemilik haknya atau punya izin), balas email
        pemberitahuan kami dengan penjelasan dan buktinya.
      </p>
    </LegalPage>
  );
}
