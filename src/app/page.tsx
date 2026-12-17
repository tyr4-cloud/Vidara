"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  IconUsers,
  IconPhoto,
  IconClock,
  IconHourglass,
  IconChevronLeft,
  IconChevronRight,
  IconFlame,
  IconLayoutGrid,
  IconList,
  IconSearch,
} from "@tabler/icons-react";
import VideoCard from "@/components/VideoCard";
import ActorBrowser from "@/components/ActorBrowser";
import PhotoCard from "@/components/PhotoCard";
import { listPhotoPosts, type PhotoPost } from "@/lib/photos";
import { AdSlot } from "@/components/Ads";
import { listVideos } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import type { Video } from "@/lib/types";
import { useCategories } from "@/lib/categories";

const LAYOUT_KEY = "vidara:layout";
const POPULAR_COUNT = 3;
// Shared by the popular row and the main grid so their cards are the same size.
const GRID = "grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3";

type SortKey = "recent" | "popular" | "longest";
const SORTS: { key: SortKey; label: string; icon: typeof IconClock }[] = [
  { key: "recent", label: "Terbaru", icon: IconClock },
  { key: "popular", label: "Populer", icon: IconFlame },
  { key: "longest", label: "Terpanjang", icon: IconHourglass },
];

function sortVideos(list: Video[], key: SortKey) {
  const copy = [...list];
  if (key === "popular") return copy.sort((a, b) => b.views - a.views);
  if (key === "longest") return copy.sort((a, b) => b.duration - a.duration);
  return copy.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
}

function Home() {
  const params = useSearchParams();
  const search = params.get("q") ?? "";
  const trending = params.get("sort") === "trending";
  const [category, setCategory] = useState("Semua");
  const [videos, setVideos] = useState<Video[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [sort, setSort] = useState<SortKey>("recent");
  const [browse, setBrowse] = useState<"kategori" | "aktor">("kategori");
  const [photos, setPhotos] = useState<PhotoPost[]>([]);

  useEffect(() => {
    listPhotoPosts({ limit: 3 }).then(setPhotos).catch(() => {});
  }, []);
  const chips = useRef<HTMLDivElement>(null);
  const categories = ["Semua", ...useCategories()];

  useEffect(() => {
    try {
      if (localStorage.getItem(LAYOUT_KEY) === "list") setLayout("list");
      if (sessionStorage.getItem("vidara:browse") === "aktor") setBrowse("aktor");
    } catch {}
  }, []);

  useEffect(() => {
    setVideos(null);
    listVideos({ search, category })
      .then((v) => setVideos(trending ? [...v].sort((a, b) => b.views - a.views) : v))
      .catch((e) => {
        setError(e.message);
        setVideos([]);
      });
  }, [search, category, trending]);

  function chooseBrowse(b: "kategori" | "aktor") {
    setBrowse(b);
    try {
      sessionStorage.setItem("vidara:browse", b);
    } catch {}
  }

  function chooseLayout(l: "grid" | "list") {
    setLayout(l);
    try {
      localStorage.setItem(LAYOUT_KEY, l);
    } catch {}
  }

  const browsingActors = !search && !trending && browse === "aktor";

  const scrollChips = (dir: number) => chips.current?.scrollBy({ left: dir * 260, behavior: "smooth" });

  // Front page only: the most-watched videos, shown above the category browser.
  const popular = !search && !trending && category === "Semua" && videos?.length ? [...videos].sort((a, b) => b.views - a.views).slice(0, POPULAR_COUNT) : [];
  // Search results can be regrouped; other views keep their own order.
  const shown = search && videos ? sortVideos(videos, sort) : videos;

  return (
    <>
      {!supabase && (
        <div className="glass rounded-xl px-4 py-2.5 text-[13px]">
          <span className="text-accent">Mode demo.</span>{" "}
          <span className="muted">Supabase belum disambungkan, jadi yang tampil adalah video contoh.</span>
        </div>
      )}

      {popular.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="flex items-center gap-2.5 text-xl font-bold tracking-[-0.04em]">
            <IconFlame size={20} className="text-accent" />
            Populer
          </h2>
          <div className={GRID}>
            {popular.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        </section>
      )}

      {!search && !trending && category === "Semua" && photos.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2.5 text-xl font-bold tracking-[-0.04em]">
              <IconPhoto size={20} className="text-accent" />
              Foto terbaru
            </h2>
            <Link href="/photos" className="muted text-sm font-semibold hover:text-fg">Lihat semua</Link>
          </div>
          <div className={GRID}>
            {photos.map((p) => (
              <PhotoCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}

      {!search && <AdSlot slot="home_banner" />}

      <div className="flex items-center justify-between gap-3">
        {search || trending ? (
          <h2 className="flex items-center gap-2.5 text-xl font-bold tracking-[-0.04em]">
            {search ? <IconSearch size={20} /> : <IconFlame size={20} />}
            {search ? `Hasil untuk "${search}"` : "Trending"}
          </h2>
        ) : (
          <div className="flex items-center gap-1" role="tablist">
            {(["kategori", "aktor"] as const).map((b) => (
              <button
                key={b}
                role="tab"
                aria-selected={browse === b}
                onClick={() => chooseBrowse(b)}
                className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xl font-bold capitalize tracking-[-0.04em] transition ${
                  browse === b ? "text-fg" : "muted hover:text-fg"
                }`}
              >
                {b === "kategori" ? <IconLayoutGrid size={20} /> : <IconUsers size={20} />}
                {b}
                {browse === b && <span className="ml-0.5 h-2 w-2 rounded-full bg-accent" />}
              </button>
            ))}
          </div>
        )}
        <div className={browsingActors ? "hidden" : "flex gap-2"}>
          <button
            onClick={() => chooseLayout("grid")}
            aria-label="Tampilan grid"
            aria-pressed={layout === "grid"}
            className={`grid h-10 w-10 place-items-center rounded-xl transition ${layout === "grid" ? "bg-accent text-white" : "bg-surface-2 hover:bg-fg/10"}`}
          >
            <IconLayoutGrid size={18} />
          </button>
          <button
            onClick={() => chooseLayout("list")}
            aria-label="Tampilan daftar"
            aria-pressed={layout === "list"}
            className={`grid h-10 w-10 place-items-center rounded-xl transition ${layout === "list" ? "bg-accent text-white" : "bg-surface-2 hover:bg-fg/10"}`}
          >
            <IconList size={18} />
          </button>
        </div>
      </div>

      {browsingActors ? (
        <ActorBrowser />
      ) : (
        <>
      <div className="relative flex items-center gap-2">
        <button
          onClick={() => scrollChips(-1)}
          aria-label="Kategori sebelumnya"
          className="hidden h-12 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 transition hover:bg-fg/10 sm:grid"
        >
          <IconChevronLeft size={18} />
        </button>
        <div ref={chips} className="no-scrollbar flex flex-1 gap-3 overflow-x-auto scroll-smooth">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`h-12 shrink-0 rounded-xl border px-6 text-sm font-semibold transition sm:min-w-[120px] ${
                c === category
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-fg/[0.08] bg-surface hover:border-fg/20"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <button
          onClick={() => scrollChips(1)}
          aria-label="Kategori berikutnya"
          className="hidden h-12 w-9 shrink-0 place-items-center rounded-lg bg-accent text-white transition hover:brightness-110 sm:grid"
        >
          <IconChevronRight size={18} />
        </button>
      </div>

      {search && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="muted mr-1 text-sm">
            {videos ? `${videos.length} video` : "Mencari…"} · urutkan:
          </span>
          {SORTS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setSort(key)}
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
      )}

      {error && <p className="text-sm text-red-500">Gagal memuat video: {error}</p>}

      {layout === "grid" ? (
        <div className={GRID}>
          {videos === null
            ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-video animate-pulse rounded-xl bg-surface-2" />)
            : shown!.map((v) => <VideoCard key={v.id} video={v} />)}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {videos === null
            ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-surface-2" />)
            : shown!.map((v) => <VideoCard key={v.id} video={v} layout="list" />)}
        </div>
      )}

      {videos?.length === 0 && <p className="muted py-10 text-center text-sm">Belum ada video di sini.</p>}
        </>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}
