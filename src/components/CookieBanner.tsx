"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconCookie } from "@tabler/icons-react";
import { getConsent, saveConsent } from "@/lib/consent";

// Informational notice only: ads and cookies are used for everyone; dismissing just hides it.
export default function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!getConsent()) setOpen(true);
  }, []);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Pemberitahuan cookie"
      className="glass fixed inset-x-2 bottom-20 z-50 mx-auto max-w-xl rounded-[20px] p-4 text-sm shadow-xl sm:bottom-4"
    >
      <div className="flex items-start gap-3">
        <IconCookie size={22} className="mt-0.5 shrink-0 text-accent" />
        <p className="flex-1">
          Situs ini memakai cookie, termasuk dari mitra iklan, agar layanan berjalan dan tetap gratis. Baca{" "}
          <Link href="/privacy" className="text-accent underline">Kebijakan Privasi</Link>.
        </p>
        <button
          className="btn-pri shrink-0"
          onClick={() => {
            saveConsent("all");
            setOpen(false);
          }}
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}
