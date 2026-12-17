"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconArrowLeft,
  IconBell,
  IconClock,
  IconLayoutDashboard,
  IconLogout,
  IconMoon,
  IconSearch,
  IconShieldCheck,
  IconSun,
  IconUpload,
  IconVideo,
} from "@tabler/icons-react";
import { supabase } from "@/lib/supabase";
import { isAdmin } from "@/lib/social";
import { gradientFor } from "@/lib/format";
import { getTheme, setTheme, type Theme } from "@/lib/theme";

export default function Header() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const [mobileSearch, setMobileSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    setThemeState(getTheme());
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    isAdmin().then(setAdmin);
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setEmail(s?.user?.email ?? null);
      // Calling Supabase inside the auth callback deadlocks the client; defer it.
      setTimeout(() => isAdmin().then(setAdmin), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setThemeState(next);
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setMobileSearch(false);
    router.push(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : "/");
  }

  const searchBox = (
    <form onSubmit={onSearch} className="flex flex-1 items-center gap-3 rounded-xl bg-surface-2 px-4 py-2.5">
      <button aria-label="Cari">
        <IconSearch size={18} className="muted" />
      </button>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cari judul, channel, kategori"
        autoFocus={mobileSearch}
        className="w-full bg-transparent text-sm outline-none placeholder:text-[rgb(var(--muted))]"
      />
    </form>
  );

  const iconBtn = "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-2 transition hover:bg-fg/10";

  if (mobileSearch)
    return (
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-fg/[0.06] bg-surface px-3 py-3 md:hidden">
        <button onClick={() => setMobileSearch(false)} aria-label="Tutup pencarian" className={iconBtn}>
          <IconArrowLeft size={20} />
        </button>
        {searchBox}
      </header>
    );

  const menuItem = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-fg/5";

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-fg/[0.06] bg-surface px-3 py-3 sm:px-6">
      <Link href="/" className="shrink-0 text-xl font-bold tracking-[-0.05em]">
        Vidara<span className="text-accent">.</span>
      </Link>

      <div className="mx-auto hidden max-w-[520px] flex-1 md:flex">{searchBox}</div>
      <div className="flex-1 md:hidden" />

      <button className={`${iconBtn} md:hidden`} onClick={() => setMobileSearch(true)} aria-label="Cari">
        <IconSearch size={19} />
      </button>
      <Link href="/upload" className="btn-pri !px-3 sm:!px-4">
        <IconUpload size={17} />
        <span className="hidden sm:inline">Upload</span>
      </Link>
      <button
        className={iconBtn}
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
        title={theme === "dark" ? "Tema terang" : "Tema gelap"}
      >
        {theme === "dark" ? <IconSun size={19} /> : <IconMoon size={19} />}
      </button>
      <button className={`${iconBtn} hidden sm:grid`} aria-label="Notifikasi">
        <IconBell size={19} />
      </button>

      {email ? (
        <div className="relative">
          <button
            onClick={() => setMenu((m) => !m)}
            aria-label="Menu akun"
            className="grid h-10 w-10 place-items-center rounded-full border-2 border-accent text-[13px] font-semibold uppercase text-white"
            style={{ background: gradientFor(email) }}
          >
            {email.slice(0, 2)}
          </button>
          {menu && (
            <div
              className="absolute right-0 top-12 w-56 rounded-xl border border-fg/10 bg-surface p-1.5 text-sm shadow-xl"
              onClick={() => setMenu(false)}
            >
              <div className="muted truncate px-3 py-2 text-xs">{email}</div>
              <Link href="/channel/me" className={menuItem}>
                <IconVideo size={18} />
                Channel saya
              </Link>
              <Link href="/studio" className={menuItem}>
                <IconLayoutDashboard size={18} />
                Studio
              </Link>
              <Link href="/watch-later" className={menuItem}>
                <IconClock size={18} />
                Tonton nanti
              </Link>
              {admin && (
                <Link href="/admin" className={menuItem}>
                  <IconShieldCheck size={18} />
                  Admin
                </Link>
              )}
              <button onClick={() => supabase?.auth.signOut().then(() => router.push("/"))} className={menuItem}>
                <IconLogout size={18} />
                Keluar
              </button>
            </div>
          )}
        </div>
      ) : (
        <Link href="/login" className="btn">Masuk</Link>
      )}
    </header>
  );
}
