"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconEye, IconFlame, IconSortAZ, IconVideo } from "@tabler/icons-react";
import Avatar from "./Avatar";
import { formatViews } from "@/lib/format";
import { listPeopleStats, type PersonStats } from "@/lib/people";

type Sort = "az" | "videos" | "popular";
const SORTS: { key: Sort; label: string; icon: typeof IconSortAZ }[] = [
  { key: "az", label: "A–Z", icon: IconSortAZ },
  { key: "videos", label: "Video terbanyak", icon: IconVideo },
  { key: "popular", label: "Terpopuler", icon: IconFlame },
];
const SORT_KEY = "vidara:actor-sort";

function sorted(list: PersonStats[], sort: Sort) {
  const copy = [...list];
  const byName = (a: PersonStats, b: PersonStats) => a.name.localeCompare(b.name, "id", { sensitivity: "base" });
  if (sort === "videos") return copy.sort((a, b) => b.video_count - a.video_count || byName(a, b));
  if (sort === "popular") return copy.sort((a, b) => b.total_views - a.total_views || byName(a, b));
  return copy.sort(byName);
}

export default function ActorBrowser() {
  const [list, setList] = useState<PersonStats[] | null>(null);
  const [sort, setSort] = useState<Sort>("az");

  useEffect(() => {
    try {
      const s = localStorage.getItem(SORT_KEY);
      if (s === "az" || s === "videos" || s === "popular") setSort(s);
    } catch {}
    listPeopleStats().then(setList).catch(() => setList([]));
  }, []);

  function choose(s: Sort) {
    setSort(s);
    try {
      localStorage.setItem(SORT_KEY, s);
    } catch {}
  }

  const shown = list ? sorted(list, sort) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {SORTS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => choose(key)}
            aria-pressed={sort === key}
            className={`flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${
              sort === key ? "bg-accent text-white" : "bg-surface-2 hover:bg-fg/10"
            }`}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {shown === null
          ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-48 animate-pulse rounded-2xl bg-surface-2" />)
          : shown.map((p, i) => (
              <Link
                key={p.slug}
                href={`/tag/${p.slug}`}
                className="group flex flex-col items-center gap-2 rounded-2xl border border-fg/[0.08] bg-surface p-4 text-center transition hover:border-accent/60 hover:bg-accent/5"
              >
                <div className="relative">
                  <div className="overflow-hidden rounded-full ring-2 ring-transparent transition group-hover:ring-accent">
                    <Avatar name={p.name} url={p.avatar_url} size={88} />
                  </div>
                  {sort !== "az" && i < 3 && (
                    <span className="absolute -right-1 -top-1 grid h-7 w-7 place-items-center rounded-full bg-accent text-xs font-bold text-white">
                      {i + 1}
                    </span>
                  )}
                </div>
                <div className="line-clamp-2 text-sm font-semibold leading-tight">{p.name}</div>
                <div className="muted flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1">
                    <IconVideo size={14} />
                    {p.video_count}
                  </span>
                  <span className="flex items-center gap-1">
                    <IconEye size={14} />
                    {formatViews(p.total_views)}
                  </span>
                </div>
              </Link>
            ))}
      </div>
      {shown?.length === 0 && <p className="muted py-10 text-center text-sm">Belum ada aktor.</p>}
    </div>
  );
}
