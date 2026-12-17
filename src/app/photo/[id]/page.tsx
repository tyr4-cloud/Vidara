"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import {
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconMaximize,
  IconShare,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import Avatar from "@/components/Avatar";
import { AdSlot } from "@/components/Ads";
import { formatViews, gradientFor, timeAgo } from "@/lib/format";
import { addPhotoView, deletePhotoPost, formatBytes, getPhotoPeople, getPhotoPost, type PhotoPost } from "@/lib/photos";
import type { Person } from "@/lib/people";
import { currentUser, isAdmin } from "@/lib/social";

export default function PhotoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [post, setPost] = useState<PhotoPost | null | undefined>(undefined);
  const [actors, setActors] = useState<Person[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [admin, setAdmin] = useState(false);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    getPhotoPost(id)
      .then((p) => {
        setPost(p);
        if (p) addPhotoView(p.id);
      })
      .catch(() => setPost(null));
    getPhotoPeople(id).then(setActors).catch(() => {});
    currentUser().then(setUser);
    isAdmin().then(setAdmin);
  }, [id]);

  const count = post?.photos?.length ?? 0;
  const go = useCallback((d: number) => setIndex((i) => (count ? (i + d + count) % count : 0)), [count]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape") setZoom(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  if (post === undefined) return <div className="aspect-video animate-pulse rounded-2xl bg-surface-2" />;
  if (post === null || !post.photos?.length)
    return (
      <div className="glass rounded-2xl p-10 text-center">
        <p className="mb-4">Album tidak ditemukan.</p>
        <Link href="/" className="btn-pri">Kembali ke beranda</Link>
      </div>
    );

  const photo = post.photos[index];
  const canDelete = !!user && (user.id === post.owner_id || admin);

  async function remove() {
    if (!post || !confirm("Hapus album ini beserta semua fotonya secara permanen?")) return;
    try {
      await deletePhotoPost(post);
      router.push("/");
    } catch {
      setToast("Album gagal dihapus");
    }
  }

  const nav = (side: "left" | "right") => (
    <button
      onClick={() => go(side === "left" ? -1 : 1)}
      aria-label={side === "left" ? "Foto sebelumnya" : "Foto berikutnya"}
      className={`absolute top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white transition hover:bg-accent ${
        side === "left" ? "left-3" : "right-3"
      }`}
    >
      {side === "left" ? <IconChevronLeft size={22} /> : <IconChevronRight size={22} />}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <section className="glass overflow-hidden rounded-2xl p-2 sm:p-2.5">
        <div className="relative flex h-[56vh] min-h-[260px] items-center justify-center overflow-hidden rounded-xl bg-black sm:h-[70vh]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={photo.id}
            src={photo.url}
            alt={`${post.title} (${index + 1})`}
            className="max-h-full max-w-full cursor-zoom-in object-contain"
            onClick={() => setZoom(true)}
          />
          {count > 1 && nav("left")}
          {count > 1 && nav("right")}
          <span className="absolute left-3 top-3 rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium text-white tabular-nums">
            {index + 1} / {count}
          </span>
          <button
            onClick={() => setZoom(true)}
            aria-label="Layar penuh"
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-lg bg-black/55 text-white hover:bg-black/75"
          >
            <IconMaximize size={18} />
          </button>
        </div>

        {count > 1 && (
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
            {post.photos.map((p, i) => (
              <button
                key={p.id}
                onClick={() => setIndex(i)}
                aria-label={`Foto ${i + 1}`}
                className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                  i === index ? "border-accent" : "border-transparent opacity-60 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumb_url ?? p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="px-1.5 pb-1 pt-3.5">
          <h1 className="mb-3 text-lg font-semibold tracking-[-0.035em]">{post.title}</h1>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/channel/${post.owner_id}`}
              className="h-9 w-9 rounded-full border-[1.5px] border-fg/30"
              style={{ background: gradientFor(post.channel_name) }}
              aria-label={post.channel_name}
            />
            <Link href={`/channel/${post.owner_id}`} className="text-[13px] font-semibold">{post.channel_name}</Link>
            <span className="flex-1" />
            <a href={photo.url} target="_blank" rel="noreferrer" download className="btn">
              <IconDownload size={16} />
              Ukuran asli
            </a>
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
            {canDelete && (
              <button className="btn hover:!bg-red-500/25" aria-label="Hapus album" onClick={remove}>
                <IconTrash size={16} />
              </button>
            )}
          </div>

          <div className="mt-3 rounded-2xl bg-fg/5 p-3 text-sm leading-relaxed">
            <b>
              {formatViews(post.views)} x dilihat · {timeAgo(post.created_at)} · {post.category}
            </b>
            <span className="muted">
              {" "}
              · Foto ini: {photo.width && photo.height ? `${photo.width}×${photo.height}` : ""} {formatBytes(photo.size_bytes)}
            </span>
            <p className="muted mt-1 whitespace-pre-line break-words">{post.description || "Tidak ada deskripsi."}</p>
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
          <AdSlot slot="watch_below" className="mt-4" />
        </div>
      </section>

      {zoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95" onClick={() => setZoom(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt="" className="max-h-full max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
          {count > 1 && (
            <div onClick={(e) => e.stopPropagation()}>
              {nav("left")}
              {nav("right")}
            </div>
          )}
          <button aria-label="Tutup" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25">
            <IconX size={22} />
          </button>
        </div>
      )}

      {toast && (
        <div className="glass fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2 text-sm lg:bottom-6">{toast}</div>
      )}
    </div>
  );
}
