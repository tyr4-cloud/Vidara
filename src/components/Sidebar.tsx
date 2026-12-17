"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconPhoto,
  IconClock,
  IconFlame,
  IconHistory,
  IconHome,
  IconLayoutDashboard,
  IconLayoutSidebarLeftCollapse,
  IconMenu2,
  IconShieldCheck,
  IconUpload,
  IconUser,
  IconUsers,
  IconVideo,
} from "@tabler/icons-react";
import { gradientFor } from "@/lib/format";
import { currentUser, displayName, isAdmin } from "@/lib/social";
import { supabase } from "@/lib/supabase";

const MAIN = [
  { href: "/", label: "Beranda", icon: IconHome },
  { href: "/?sort=trending", label: "Trending", icon: IconFlame },
  { href: "/subscriptions", label: "Langganan", icon: IconUsers },
  { href: "/photos", label: "Foto", icon: IconPhoto },
];
const YOU = [
  { href: "/history", label: "Riwayat", icon: IconHistory },
  { href: "/watch-later", label: "Tonton nanti", icon: IconClock },
  { href: "/channel/me", label: "Channel saya", icon: IconVideo },
  { href: "/studio", label: "Studio", icon: IconLayoutDashboard },
];
const MOBILE = [
  { href: "/", label: "Beranda", icon: IconHome },
  { href: "/subscriptions", label: "Langganan", icon: IconUsers },
  { href: "/upload", label: "Upload", icon: IconUpload },
  { href: "/history", label: "Riwayat", icon: IconHistory },
  { href: "/channel/me", label: "Saya", icon: IconUser },
];

const KEY = "vidara:sidebar";

export default function Sidebar() {
  const path = usePathname();
  const params = useSearchParams();
  const current = params.toString() ? `${path}?${params.toString()}` : path;
  const active = (href: string) => href === current;
  const [admin, setAdmin] = useState(false);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    try {
      setOpen(localStorage.getItem(KEY) === "open");
    } catch {}
    const refresh = () => {
      isAdmin().then(setAdmin);
      currentUser().then((u) => setName(u ? displayName(u) : null));
    };
    refresh();
    if (!supabase) return;
    // Calling Supabase inside the auth callback deadlocks the client; defer it.
    const { data } = supabase.auth.onAuthStateChange(() => {
      setTimeout(refresh, 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  function toggle() {
    setOpen((o) => {
      try {
        localStorage.setItem(KEY, o ? "closed" : "open");
      } catch {}
      return !o;
    });
  }

  const link = ({ href, label, icon: Icon }: (typeof MAIN)[number]) => (
    <Link
      key={label}
      href={href}
      title={open ? undefined : label}
      className={`relative flex h-11 items-center gap-3 rounded-xl transition ${open ? "px-3" : "justify-center"} ${
        active(href) ? "text-accent" : "muted hover:bg-fg/5 hover:text-fg"
      }`}
    >
      {active(href) && <span className="absolute -left-3 top-2 h-7 w-[3px] rounded-r bg-accent" />}
      <Icon size={21} stroke={active(href) ? 2.2 : 1.8} />
      {open && <span className="text-sm">{label}</span>}
    </Link>
  );

  return (
    <>
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col gap-1 overflow-y-auto border-r border-fg/[0.06] bg-surface px-3 py-4 transition-[width] lg:flex ${
          open ? "w-[220px]" : "w-[76px]"
        }`}
      >
        <button
          onClick={toggle}
          aria-label={open ? "Ciutkan menu" : "Lebarkan menu"}
          className={`mb-3 flex h-11 items-center rounded-xl bg-surface-2 transition hover:bg-fg/10 ${open ? "gap-3 px-3" : "justify-center"}`}
        >
          {open ? <IconLayoutSidebarLeftCollapse size={21} /> : <IconMenu2 size={21} />}
          {open && <span className="text-sm">Menu</span>}
        </button>

        <Link
          href={name ? "/channel/me" : "/login"}
          title={name ?? "Masuk"}
          className={`mb-3 flex items-center gap-3 ${open ? "px-1" : "justify-center"}`}
        >
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-fg/15 text-sm font-semibold uppercase text-white"
            style={{ background: name ? gradientFor(name) : "rgb(var(--surface-2))" }}
          >
            {name ? name.slice(0, 2) : <IconUser size={18} className="muted" />}
          </span>
          {open && <span className="truncate text-sm font-semibold">{name ?? "Masuk"}</span>}
        </Link>

        {MAIN.map(link)}
        <hr className="my-2 border-fg/[0.08]" />
        {YOU.map(link)}
        {admin && (
          <>
            <hr className="my-2 border-fg/[0.08]" />
            {link({ href: "/admin", label: "Admin", icon: IconShieldCheck })}
          </>
        )}
      </aside>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-fg/[0.08] bg-surface py-2 lg:hidden">
        {MOBILE.map(({ href, label, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            className={`flex flex-col items-center gap-0.5 text-[11px] ${active(href) ? "text-accent" : "muted"}`}
          >
            <Icon size={21} />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
