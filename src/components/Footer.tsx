"use client";

import Link from "next/link";
import { SITE } from "@/lib/site";

const LINKS = [
  { href: "/about", label: "Tentang" },
  { href: "/contact", label: "Kontak" },
  { href: "/terms", label: "Syarat" },
  { href: "/privacy", label: "Privasi" },
  { href: "/copyright", label: "Hak cipta" },
];

export default function Footer() {
  return (
    <footer className="muted mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="hover:text-fg">
          {l.label}
        </Link>
      ))}
      <span className="w-full sm:ml-auto sm:w-auto">© {new Date().getFullYear()} {SITE.name}</span>
    </footer>
  );
}
