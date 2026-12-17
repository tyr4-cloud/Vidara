import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: `Tentang · ${SITE.name}` };

export default function AboutPage() {
  return (
    <LegalPage title={`Tentang ${SITE.name}`} dated={false}>
      <p>
        {SITE.name} adalah tempat untuk mengunggah, menonton, dan berbagi video. Siapa pun bisa membuat channel, mengunggah
        karyanya, dan membangun penonton sendiri.
      </p>
      <h2>Yang bisa kamu lakukan</h2>
      <ul>
        <li>Menonton video dengan player yang ringan, lengkap dengan preview dan shortcut keyboard.</li>
        <li>Membuat channel dan mengunggah video.</li>
        <li>Menyukai, berkomentar, berlangganan, dan menyimpan video untuk ditonton nanti.</li>
      </ul>
      <h2>Komunitas yang aman</h2>
      <p>
        Kami hanya menerima konten asli atau yang sudah berizin. Baca <Link href="/terms">Syarat dan Ketentuan</Link> serta{" "}
        <Link href="/copyright">Kebijakan Hak Cipta</Link>.
      </p>
      <h2>Hubungi kami</h2>
      <p>
        Lihat halaman <Link href="/contact">Kontak</Link>.
      </p>
    </LegalPage>
  );
}
