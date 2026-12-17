"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { IconClock, IconClockCheck, IconEdit, IconFlag, IconShare, IconSparkles, IconThumbUp, IconTrash } from "@tabler/icons-react";
import VideoPlayer from "@/components/VideoPlayer";
import Thumb from "@/components/Thumb";
import Comments from "@/components/Comments";
import { AdSlot } from "@/components/Ads";
import Avatar from "@/components/Avatar";
import EmbedPlayer from "@/components/EmbedPlayer";
import { getVideoPeople, type Person } from "@/lib/people";
import { addView, getVideo, listVideos } from "@/lib/data";
import { formatViews, gradientFor, timeAgo } from "@/lib/format";
import { addToHistory } from "@/lib/history";
import {
  currentUser,
  deleteVideo,
  getLikes,
  getSubs,
  isAdmin,
  isSaved,
  reportVideo,
  setLike,
  setSaved,
  setSub,
} from "@/lib/social";
import { supabase } from "@/lib/supabase";
import type { Video } from "@/lib/types";

const REASONS = ["Konten bajakan / hak cipta", "Kekerasan atau konten berbahaya", "Konten seksual", "Spam atau penipuan", "Lainnya"];

export default function WatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [video, setVideo] = useState<Video | null | undefined>(undefined);
  const [others, setOthers] = useState<Video[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [admin, setAdmin] = useState(false);
  const [likes, setLikes] = useState({ count: 0, liked: false });
  const [subs, setSubs] = useState({ count: 0, subscribed: false });
  const [saved, setSavedState] = useState(false);
  const [actors, setActors] = useState<Person[]>([]);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [v, u, adm] = await Promise.all([getVideo(id), currentUser(), isAdmin()]);
      if (!alive) return;
      setVideo(v);
      setUser(u);
      setAdmin(adm);
      if (!v) return;
      addView(v.id);
      addToHistory(v);
      getLikes(v.id, u?.id).then((l) => alive && setLikes(l));
      getVideoPeople(v.id).then((p) => alive && setActors(p)).catch(() => {});
      if (u) isSaved(v.id, u.id).then((s) => alive && setSavedState(s));
      if (v.owner_id) getSubs(v.owner_id, u?.id).then((s) => alive && setSubs(s));
    })();
    listVideos().then((all) => alive && setOthers(all.filter((v) => v.id !== id).slice(0, 8)));
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  function needLogin() {
    if (!supabase) return setToast("Fitur ini aktif setelah Supabase disambungkan"), true;
    if (!user) return router.push("/login"), true;
    return false;
  }

  async function toggleLike() {
    if (needLogin() || !video) return;
    const next = !likes.liked;
    setLikes((l) => ({ liked: next, count: l.count + (next ? 1 : -1) }));
    try {
      await setLike(video.id, user!.id, next);
    } catch {
      setLikes((l) => ({ liked: !next, count: l.count + (next ? -1 : 1) }));
      setToast("Gagal menyimpan suka");
    }
  }

  async function toggleSub() {
    if (needLogin() || !video?.owner_id) return;
    if (video.owner_id === user!.id) return setToast("Ini channel kamu sendiri");
    const next = !subs.subscribed;
    setSubs((s) => ({ subscribed: next, count: s.count + (next ? 1 : -1) }));
    try {
      await setSub(video.owner_id, user!.id, next);
    } catch {
      setSubs((s) => ({ subscribed: !next, count: s.count + (next ? -1 : 1) }));
      setToast("Gagal menyimpan langganan");
    }
  }

  async function toggleSave() {
    if (needLogin() || !video) return;
    const next = !saved;
    setSavedState(next);
    try {
      await setSaved(video.id, user!.id, next);
      setToast(next ? "Disimpan ke Tonton nanti" : "Dihapus dari Tonton nanti");
    } catch {
      setSavedState(!next);
      setToast("Gagal menyimpan");
    }
  }

  async function sendReport() {
    if (!video || !user) return;
    if (!reason) return setToast("Pilih alasan dulu");
    try {
      await reportVideo(video.id, user.id, reason);
      setReportOpen(false);
      setReason("");
      setToast("Laporan terkirim. Terima kasih.");
    } catch (err) {
      setReportOpen(false);
      setToast(err instanceof Error && err.message.startsWith("Kamu") ? err.message : "Laporan gagal dikirim");
    }
  }

  async function removeVideo() {
    if (!video || !confirm("Hapus video ini secara permanen?")) return;
    try {
      await deleteVideo(video);
      router.push("/");
    } catch {
      setToast("Video gagal dihapus");
    }
  }

  if (video === undefined) return <div className="glass aspect-video animate-pulse rounded-2xl" />;
  if (video === null)
    return (
      <div className="glass rounded-2xl p-10 text-center">
        <p className="mb-4">Video tidak ditemukan.</p>
        <Link href="/" className="btn-pri">Kembali ke beranda</Link>
      </div>
    );

  const next = others[0];
  const isOwner = !!user && user.id === video.owner_id;
  const channelHref = video.owner_id ? `/channel/${video.owner_id}` : "#";

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]">
      <div className="glass rounded-2xl p-2 sm:p-2.5">
        {video.hidden && (
          <div className="mb-2 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-4 py-2.5 text-sm text-amber-600 dark:text-amber-300">
            Video ini disembunyikan dari publik karena beberapa laporan. Hanya pemilik dan admin yang bisa melihatnya.
          </div>
        )}
        {video.status && video.status !== "ready" ? (
          <div className="grid aspect-video place-items-center rounded-2xl bg-black/60 p-6 text-center text-sm">
            {video.status === "processing"
              ? "Video sedang diproses (membuat 360p–1080p). Coba muat ulang beberapa menit lagi."
              : "Video ini gagal diproses. Hapus lalu upload ulang."}
          </div>
        ) : video.source === "embed" && video.embed_url ? (
          <EmbedPlayer src={video.embed_url} aspect={video.embed_aspect} title={video.title} />
        ) : (
          <VideoPlayer
            id={video.id}
            src={video.video_url}
            poster={video.thumbnail_url}
            onEnded={() => next && router.push(`/watch/${next.id}`)}
          />
        )}
        <div className="px-1.5 pb-1 pt-3.5">
          <h1 className="mb-3 text-lg font-semibold tracking-[-0.035em]">{video.title}</h1>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href={channelHref} className="h-9 w-9 rounded-full border-[1.5px] border-fg/30" style={{ background: gradientFor(video.channel_name) }} aria-label={video.channel_name} />
            <Link href={channelHref}>
              <div className="text-[13px] font-semibold">{video.channel_name}</div>
              <div className="muted text-xs">{formatViews(subs.count)} pelanggan</div>
            </Link>
            {!isOwner && (
              <button className={subs.subscribed ? "btn" : "btn-pri"} onClick={toggleSub}>
                {subs.subscribed ? "Berlangganan" : "Langganan"}
              </button>
            )}
            <span className="flex-1" />
            <button className="btn" onClick={toggleLike} aria-pressed={likes.liked}>
              <IconThumbUp size={16} className={likes.liked ? "text-accent" : ""} />
              {formatViews(likes.count)}
            </button>
            <button
              className="btn"
              onClick={() => {
                navigator.clipboard?.writeText(location.href);
                setToast("Link disalin");
              }}
            >
              <IconShare size={16} />
              Bagikan
            </button>
            <button className="btn" onClick={toggleSave} aria-pressed={saved}>
              {saved ? <IconClockCheck size={16} className="text-accent" /> : <IconClock size={16} />}
              {saved ? "Tersimpan" : "Simpan"}
            </button>
            {isOwner && (
              <Link href="/studio" className="btn" aria-label="Edit di Studio">
                <IconEdit size={16} />
              </Link>
            )}
            {isOwner || admin ? (
              <button className="btn hover:!bg-red-500/25" aria-label="Hapus video" onClick={removeVideo}>
                <IconTrash size={16} />
              </button>
            ) : (
              <button className="btn" aria-label="Laporkan" onClick={() => !needLogin() && setReportOpen(true)}>
                <IconFlag size={16} />
              </button>
            )}
          </div>
          <div className="mt-3 rounded-2xl bg-fg/5 p-3 text-sm leading-relaxed">
            <b>
              {formatViews(video.views)} x ditonton · {timeAgo(video.created_at)}
            </b>
            {video.source && video.source !== "upload" && video.provider && (
              <span className="muted">
                {" "}· Sumber:{" "}
                <a href={video.video_url} target="_blank" rel="noreferrer nofollow" className="text-accent hover:underline">
                  {video.provider}
                </a>
              </span>
            )}
            <p className="muted mt-1 whitespace-pre-line break-words">{video.description || "Tidak ada deskripsi."}</p>
            {actors.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-fg/[0.08] pt-3">
                <span className="text-xs font-semibold uppercase tracking-wide">Aktor</span>
                {actors.map((p) => (
                  <Link
                    key={p.slug}
                    href={`/tag/${p.slug}`}
                    className="flex items-center gap-2 rounded-full bg-fg/[0.07] py-1 pl-1 pr-3 text-sm font-semibold transition hover:bg-accent hover:text-white"
                  >
                    <Avatar name={p.name} url={p.avatar_url} size={26} />
                    {p.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <p className="muted mt-3 hidden text-xs sm:block">
            Shortcut: Spasi/K putar-jeda · ←/→ 10 detik · ↑/↓ volume · M bisu · F layar penuh
          </p>
          <AdSlot slot="watch_below" className="mt-4" />
          <Comments videoId={video.id} user={user} admin={admin} />
        </div>
      </div>

      <div className="glass flex h-fit flex-col gap-2 rounded-2xl p-3">
        <AdSlot slot="watch_sidebar" className="mb-2" />
        <h2 className="flex items-center gap-2 px-1 text-base font-semibold tracking-[-0.035em]">
          <IconSparkles size={18} />
          Berikutnya
        </h2>
        {others.length === 0 && <p className="muted px-1 text-sm">Belum ada video lain.</p>}
        {others.map((v) => (
          <Link key={v.id} href={`/watch/${v.id}`} className="flex gap-2.5 rounded-2xl p-1.5 transition hover:bg-fg/10">
            <Thumb video={v} className="w-[140px] shrink-0 !rounded-[10px]" />
            <div className="min-w-0">
              <div className="line-clamp-2 text-[13px] font-semibold leading-snug">{v.title}</div>
              <div className="muted mt-1 text-xs">{v.channel_name}</div>
              <div className="muted text-xs">{formatViews(v.views)} x</div>
            </div>
          </Link>
        ))}
      </div>

      {reportOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setReportOpen(false)}>
          <div className="glass w-full max-w-sm rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-3 text-base font-semibold">Laporkan video</h2>
            <div className="flex flex-col gap-1.5">
              {REASONS.map((r) => (
                <label key={r} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm hover:bg-fg/10">
                  <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-[rgb(var(--accent))]" />
                  {r}
                </label>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button className="btn" onClick={() => setReportOpen(false)}>Batal</button>
              <button className="btn-pri" onClick={sendReport}>Kirim laporan</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="glass fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2 text-sm lg:bottom-6">{toast}</div>
      )}
    </div>
  );
}
