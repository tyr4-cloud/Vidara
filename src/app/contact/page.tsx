import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: `Kontak · ${SITE.name}` };

export default function ContactPage() {
  return (
    <LegalPage title="Kontak" dated={false}>
      <p>
        Untuk pertanyaan, kerja sama, atau iklan, kirim email ke{" "}
        <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>. Kami biasanya membalas dalam 2–3 hari kerja.
      </p>
      <h2>Laporan konten</h2>
      <p>
        Untuk video yang melanggar aturan, pakai tombol lapor (ikon bendera) di halaman video. Untuk pelanggaran hak cipta,
        ikuti prosedur di halaman <Link href="/copyright">Hak Cipta</Link>.
      </p>
    </LegalPage>
  );
}
