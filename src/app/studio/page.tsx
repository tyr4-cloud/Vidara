"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { IconEdit, IconExternalLink, IconPhoto, IconTrash, IconVideo } from "@tabler/icons-react";
import { deletePhotoPost, listPhotoPosts, type PhotoPost } from "@/lib/photos";
import Thumb from "@/components/Thumb";
import ActorInput from "@/components/ActorInput";
import { getVideoPeople, setVideoPeople } from "@/lib/people";
import { useCategories } from "@/lib/categories";
import { listVideos } from "@/lib/data";
import { formatViews, timeAgo } from "@/lib/format";
import { currentUser, deleteVideo, updateVideo } from "@/lib/social";
import type { Video } from "@/lib/types";
import { syncVideo } from "@/lib/upload";

export default function StudioPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [videos, setVideos] = useState<Video[] | null>(null);
  const [editing, setEditing] = useState<Video | null>(null);
  const [albums, setAlbums] = useState<PhotoPost[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    currentUser().then((u) => {
      setUser(u);
      if (!u) return router.replace("/login");
      listVideos({ owners: [u.id] }).then(setVideos).catch(() => setVideos([]));
      listPhotoPosts({ owners: [u.id] }).then(setAlbums).catch(() => setAlbums([]));
    });
  }, [router]);

  // Check Bunny for videos still encoding, every 10 seconds while the page is open.
  const pending = (videos ?? []).filter((v) => v.status === "processing").map((v) => v.id).join(",");
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(async () => {
      for (const id of pending.split(",")) {
        const s = await syncVideo(id).catch(() => null);
        if (s && s.status !== "processing" && user) {
          setVideos(await listVideos({ owners: [user.id] }).catch(() => videos));
        }
      }
    }, 10000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, user]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  async function removeAlbum(a: PhotoPost) {
    if (!confirm(`Hapus album "${a.title}" beserta semua fotonya secara permanen?`)) return;
    try {
      await deletePhotoPost(a);
      setAlbums((list) => list?.filter((x) => x.id !== a.id) ?? null);
      setToast("Album dihapus");
    } catch {
      setToast("Album gagal dihapus");
    }
  }

  async function remove(v: Video) {
    if (!confirm(`Hapus "${v.title}" secara permanen?`)) return;
    try {
      await deleteVideo(v);
      setVideos((list) => list?.filter((x) => x.id !== v.id) ?? null);
      setToast("Video dihapus");
    } catch {
      setToast("Video gagal dihapus");
    }
  }

  if (!user) return <div className="glass h-40 animate-pulse rounded-2xl" />;

  const totalViews = (videos ?? []).reduce((n, v) => n + v.views, 0);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.035em]">
          <IconVideo size={20} />
          Studio
        </h1>
        <Link href="/upload" className="btn-pri">Upload video</Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Video" value={String(videos?.length ?? 0)} />
        <Stat label="Total ditonton" value={formatViews(totalViews)} />
        <Stat label="Rata-rata per video" value={formatViews(videos?.length ? Math.round(totalViews / videos.length) : 0)} />
      </div>

      <div className="glass flex flex-col rounded-2xl p-2">
        {videos === null && <div className="h-24 animate-pulse" />}
        {videos?.length === 0 && <p className="muted py-10 text-center text-sm">Kamu belum upload video.</p>}
        {videos?.map((v) => (
          <div key={v.id} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-fg/5">
            <Link href={`/watch/${v.id}`} className="w-28 shrink-0 sm:w-40">
              <Thumb video={v} className="!rounded-[10px]" />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="line-clamp-1 text-sm font-semibold">
                {v.hidden && <span className="mr-2 rounded-full bg-amber-400/20 px-2 py-0.5 text-xs font-normal text-amber-500">Disembunyikan</span>}
                {v.status === "processing" && (
                  <span className="mr-2 rounded-full bg-blue-500/20 px-2 py-0.5 text-xs font-normal text-blue-500">Diproses</span>
                )}
                {v.status === "failed" && (
                  <span className="mr-2 rounded-full bg-red-500/25 px-2 py-0.5 text-xs font-normal text-red-500">Gagal diproses</span>
                )}
                {v.title}
              </div>
              <div className="muted text-xs">
                {v.category} · {formatViews(v.views)} x ditonton · {timeAgo(v.created_at)}
              </div>
              <div className="muted mt-0.5 line-clamp-1 hidden text-xs sm:block">{v.description || "Tidak ada deskripsi"}</div>
            </div>
            <div className="flex gap-1">
              <button className="btn !px-2.5" aria-label="Edit" onClick={() => setEditing(v)}>
                <IconEdit size={16} />
              </button>
              <Link href={`/watch/${v.id}`} className="btn hidden !px-2.5 sm:inline-flex" aria-label="Buka">
                <IconExternalLink size={16} />
              </Link>
              <button className="btn !px-2.5 hover:!bg-red-500/25" aria-label="Hapus" onClick={() => remove(v)}>
                <IconTrash size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <h2 className="mt-2 flex items-center gap-2 text-base font-semibold tracking-[-0.035em]">
        <IconPhoto size={18} />
        Album foto
      </h2>
      <div className="glass flex flex-col rounded-2xl p-2">
        {albums === null && <div className="h-20 animate-pulse" />}
        {albums?.length === 0 && (
          <p className="muted py-8 text-center text-sm">
            Belum ada album. <Link href="/upload/photo" className="text-accent underline">Upload foto</Link>
          </p>
        )}
        {albums?.map((a) => (
          <div key={a.id} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-fg/5">
            <Link href={`/photo/${a.id}`} className="aspect-video w-28 shrink-0 overflow-hidden rounded-[10px] bg-surface-2 sm:w-40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {a.cover_url && <img src={a.cover_url} alt="" className="h-full w-full object-cover" />}
            </Link>
            <div className="min-w-0 flex-1">
              <div className="line-clamp-1 text-sm font-semibold">{a.title}</div>
              <div className="muted text-xs">
                {a.photo_count} foto · {a.category} · {formatViews(a.views)} x dilihat · {timeAgo(a.created_at)}
              </div>
            </div>
            <button className="btn !px-2.5 hover:!bg-red-500/25" aria-label="Hapus album" onClick={() => removeAlbum(a)}>
              <IconTrash size={16} />
            </button>
          </div>
        ))}
      </div>

      {editing && (
        <EditDialog
          video={editing}
          onClose={() => setEditing(null)}
          onSaved={(v) => {
            setVideos((list) => list?.map((x) => (x.id === v.id ? v : x)) ?? null);
            setEditing(null);
            setToast("Perubahan disimpan");
          }}
        />
      )}

      {toast && (
        <div className="glass fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2 text-sm lg:bottom-6">{toast}</div>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-2xl px-4 py-3">
      <div className="muted text-xs">{label}</div>
      <div className="text-xl font-bold tracking-[-0.04em]">{value}</div>
    </div>
  );
}

function EditDialog({ video, onClose, onSaved }: { video: Video; onClose: () => void; onSaved: (v: Video) => void }) {
  const [title, setTitle] = useState(video.title);
  const [desc, setDesc] = useState(video.description ?? "");
  const [category, setCategory] = useState(video.category);
  const categories = useCategories();
  const [thumb, setThumb] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actors, setActors] = useState<string[] | null>(null);

  useEffect(() => {
    getVideoPeople(video.id)
      .then((list) => setActors(list.map((p) => p.slug)))
      .catch(() => setActors([]));
  }, [video.id]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("Judul wajib diisi.");
    if (thumb && !thumb.type.startsWith("image/")) return setError("Thumbnail harus berupa gambar.");
    setBusy(true);
    setError(null);
    try {
      const updated = await updateVideo(video, { title: title.trim(), description: desc.trim(), category }, thumb);
      if (actors) await setVideoPeople(video.id, actors);
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <form onSubmit={save} className="glass flex w-full max-w-lg flex-col gap-3 rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold">Edit video</h2>
        <label className="flex flex-col gap-1.5 text-sm">
          Judul
          <input
            className="field"
            maxLength={100}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Deskripsi
          <textarea className="field min-h-[100px]" maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </label>
        <div className="flex flex-col gap-1.5 text-sm">
          Aktor
          {actors === null ? <div className="field h-[46px] animate-pulse" /> : <ActorInput value={actors} onChange={setActors} />}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            Kategori
            <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map((c) => (
                <option key={c} className="bg-surface">{c}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            Ganti thumbnail
            <span className="field flex cursor-pointer items-center gap-2">
              <IconPhoto size={18} className="muted" />
              <span className="muted truncate">{thumb?.name ?? "Pilih gambar"}</span>
              <input type="file" accept="image/*" hidden onChange={(e) => setThumb(e.target.files?.[0] ?? null)} />
            </span>
          </label>
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <div className="mt-1 flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>Batal</button>
          <button className="btn-pri" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
        </div>
      </form>
    </div>
  );
}
