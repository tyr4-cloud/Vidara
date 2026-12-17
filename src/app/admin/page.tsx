"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconAd2, IconCategory, IconFlag, IconMovie, IconShieldCheck } from "@tabler/icons-react";
import PeopleManager from "@/components/PeopleManager";
import AdsManager from "@/components/AdsManager";
import CategoryManager from "@/components/CategoryManager";
import Thumb from "@/components/Thumb";
import { timeAgo } from "@/lib/format";
import { deleteVideo, dismissReport, isAdmin, listReports, setHidden, type Report } from "@/lib/social";
import type { Video } from "@/lib/types";

export default function AdminPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<"laporan" | "kategori" | "aktor" | "iklan">("laporan");
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setReports(await listReports());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat laporan");
    }
  }

  useEffect(() => {
    isAdmin().then((ok) => {
      setAllowed(ok);
      if (ok) load();
    });
  }, []);

  async function dismiss(id: string) {
    await dismissReport(id).catch(() => setError("Gagal mengabaikan laporan"));
    setReports((r) => r.filter((x) => x.id !== id));
  }

  async function toggleHidden(videoId: string, hidden: boolean) {
    try {
      await setHidden(videoId, hidden);
      setReports((list) =>
        list.map((r) => (r.video?.id === videoId ? { ...r, video: { ...r.video, hidden } } : r)),
      );
    } catch {
      setError("Gagal mengubah status video");
    }
  }

  async function remove(v: NonNullable<Report["video"]>) {
    if (!confirm(`Hapus video "${v.title}" secara permanen?`)) return;
    try {
      await deleteVideo(v);
      setReports((r) => r.filter((x) => x.video?.id !== v.id));
    } catch {
      setError("Video gagal dihapus");
    }
  }

  if (allowed === null) return <div className="glass h-40 animate-pulse rounded-2xl" />;
  if (!allowed)
    return (
      <div className="glass rounded-2xl p-10 text-center text-sm">
        Halaman ini khusus admin.
      </div>
    );

  // Group reports per video so one video with many reports shows once.
  const grouped = new Map<string, { video: NonNullable<Report["video"]>; items: Report[] }>();
  for (const r of reports) {
    if (!r.video) continue;
    const g = grouped.get(r.video.id) ?? { video: r.video, items: [] };
    g.items.push(r);
    grouped.set(r.video.id, g);
  }

  return (
    <>
      <h1 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.035em]">
        <IconShieldCheck size={20} />
        Panel admin
      </h1>
      <div className="flex flex-wrap gap-2">
        {(["laporan", "kategori", "aktor", "iklan"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
            className={`flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold capitalize transition ${
              tab === t ? "bg-accent text-white" : "bg-surface-2 hover:bg-fg/10"
            }`}
          >
            {t === "laporan" ? <IconFlag size={17} /> : t === "kategori" ? <IconCategory size={17} /> : t === "aktor" ? <IconMovie size={17} /> : <IconAd2 size={17} />}
            {t}
            {t === "laporan" && grouped.size > 0 && (
              <span className="rounded-full bg-white/25 px-1.5 text-xs">{grouped.size}</span>
            )}
          </button>
        ))}
      </div>
      {tab === "kategori" ? <CategoryManager /> : tab === "aktor" ? <PeopleManager /> : tab === "iklan" ? <AdsManager /> : <>
      {error && <p className="text-sm text-red-500">{error}</p>}
      {grouped.size === 0 && <p className="muted py-10 text-center text-sm">Tidak ada laporan. Semua aman.</p>}
      <div className="flex flex-col gap-3">
        {[...grouped.values()].map(({ video, items }) => (
          <div key={video.id} className="glass flex flex-col gap-3 rounded-[18px] p-3 sm:flex-row">
            <Link href={`/watch/${video.id}`} className="sm:w-56 sm:shrink-0">
              <Thumb video={{ ...video, duration: 0 } as Video} />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/watch/${video.id}`} className="font-semibold">{video.title}</Link>
              <div className="muted text-xs">
                {video.channel_name} · {items.length} laporan
                {video.hidden && <span className="ml-2 rounded-full bg-amber-400/20 px-2 py-0.5 text-amber-500">Disembunyikan</span>}
              </div>
              <ul className="mt-2 flex flex-col gap-1 text-sm">
                {items.map((r) => (
                  <li key={r.id} className="flex items-center gap-2">
                    <span className="flex-1">{r.reason}</span>
                    <span className="muted text-xs">{timeAgo(r.created_at)}</span>
                    <button className="muted text-xs hover:text-fg" onClick={() => dismiss(r.id)}>Abaikan</button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap items-start gap-2">
              <button className="btn" onClick={() => toggleHidden(video.id, !video.hidden)}>
                {video.hidden ? "Tampilkan lagi" : "Sembunyikan"}
              </button>
              <button className="btn hover:!bg-red-500/25" onClick={() => remove(video)}>Hapus video</button>
            </div>
          </div>
        ))}
      </div>
      </>}
    </>
  );
}
