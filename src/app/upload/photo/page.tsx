"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { IconArrowLeft, IconArrowRight, IconCloudUpload, IconX } from "@tabler/icons-react";
import ActorInput from "@/components/ActorInput";
import UploadTabs from "@/components/UploadTabs";
import { useCategories } from "@/lib/categories";
import { MAX_PHOTOS, MAX_PHOTO_MB, PHOTO_ACCEPT, checkPhoto, createPhotoPost, formatBytes } from "@/lib/photos";
import { supabase } from "@/lib/supabase";

type Item = { file: File; url: string };

export default function PhotoUploadPage() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const categories = useCategories();
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("Lainnya");
  const [actors, setActors] = useState<string[]>([]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return setUser(null);
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  useEffect(() => () => itemsRef.current.forEach((i) => URL.revokeObjectURL(i.url)), []);

  function add(list: FileList | File[] | null) {
    if (!list) return;
    setError(null);
    const files = Array.from(list);
    const problems = files.map(checkPhoto).filter(Boolean);
    const ok = files.filter((f) => !checkPhoto(f));
    const room = MAX_PHOTOS - items.length;
    if (ok.length > room) problems.push(`Maksimal ${MAX_PHOTOS} foto per album.`);
    const next = ok.slice(0, Math.max(0, room)).map((file) => ({ file, url: URL.createObjectURL(file) }));
    setItems((cur) => [...cur, ...next]);
    if (!title && next[0]) setTitle(next[0].file.name.replace(/\.[^.]+$/, ""));
    if (problems.length) setError(problems.join(" "));
  }

  function remove(i: number) {
    URL.revokeObjectURL(items[i].url);
    setItems((cur) => cur.filter((_, j) => j !== i));
  }

  function move(i: number, dir: -1 | 1) {
    setItems((cur) => {
      const next = [...cur];
      [next[i], next[i + dir]] = [next[i + dir], next[i]];
      return next;
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!items.length) return setError("Pilih minimal satu foto.");
    if (!title.trim()) return setError("Judul wajib diisi.");
    setBusy(true);
    setError(null);
    setProgress({ done: 0, total: items.length });
    try {
      const id = await createPhotoPost(
        user,
        { title: title.trim(), description: desc.trim(), category },
        items.map((i) => i.file),
        actors,
        (done, total) => setProgress({ done, total }),
      );
      router.push(`/photo/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload gagal.");
      setBusy(false);
      setProgress(null);
    }
  }

  if (user === undefined) return <div className="glass h-64 animate-pulse rounded-2xl" />;

  const totalMb = items.reduce((n, i) => n + i.file.size, 0);
  const pct = progress ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="mb-4 text-xl font-semibold tracking-[-0.035em]">Upload</h1>
      <UploadTabs active="photo" />

      {!user && (
        <div className="glass mb-4 rounded-2xl px-4 py-3 text-sm">
          Kamu perlu <Link href="/login" className="text-accent underline">masuk</Link> dulu untuk upload.
        </div>
      )}

      <form onSubmit={submit} className="glass flex flex-col gap-4 rounded-2xl p-4 sm:p-6">
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            add(e.dataTransfer.files);
          }}
          disabled={busy || items.length >= MAX_PHOTOS}
          className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 transition ${
            items.length ? "py-6" : "aspect-video"
          } ${drag ? "border-accent bg-accent/10" : "border-fg/20 hover:border-fg/40"}`}
        >
          <IconCloudUpload size={items.length ? 32 : 48} className="text-accent" />
          <span className="font-semibold">{items.length ? "Tambah foto lagi" : "Tarik foto ke sini atau klik untuk memilih"}</span>
          <span className="muted text-xs">
            JPG, PNG, WebP, GIF, AVIF · sampai 4K · maks {MAX_PHOTO_MB} MB per foto · {MAX_PHOTOS} foto per album
          </span>
        </button>
        <input ref={input} type="file" accept={PHOTO_ACCEPT} multiple hidden onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }} />

        {items.length > 0 && (
          <div>
            <div className="muted mb-2 text-xs">
              {items.length} foto · {formatBytes(totalMb)} · foto pertama jadi sampul
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {items.map((it, i) => (
                <div key={it.url} className="group relative aspect-square overflow-hidden rounded-lg bg-surface-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.url} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-accent px-1.5 text-[10px] font-semibold text-white">Sampul</span>}
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/70 to-transparent p-1.5 text-white">
                    <span className="flex gap-1">
                      <button type="button" aria-label="Geser ke kiri" disabled={busy || i === 0} onClick={() => move(i, -1)} className="disabled:opacity-30">
                        <IconArrowLeft size={16} />
                      </button>
                      <button type="button" aria-label="Geser ke kanan" disabled={busy || i === items.length - 1} onClick={() => move(i, 1)} className="disabled:opacity-30">
                        <IconArrowRight size={16} />
                      </button>
                    </span>
                    <button type="button" aria-label="Hapus foto" disabled={busy} onClick={() => remove(i)}>
                      <IconX size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <label className="flex flex-col gap-1.5 text-sm">
          Judul
          <input className="field" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul album" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Deskripsi
          <textarea className="field min-h-[90px]" maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ceritakan tentang foto-foto ini" />
        </label>
        <div className="flex flex-col gap-1.5 text-sm">
          Aktor
          <ActorInput value={actors} onChange={setActors} />
        </div>
        <label className="flex flex-col gap-1.5 text-sm">
          Kategori
          <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => (
              <option key={c} className="bg-surface">{c}</option>
            ))}
          </select>
        </label>

        {error && <p className="text-sm text-red-500">{error}</p>}

        {progress && (
          <div className="rounded-2xl bg-fg/5 p-3">
            <div className="mb-2 flex justify-between text-sm">
              <span>Mengupload foto {Math.min(progress.done + 1, progress.total)} dari {progress.total}…</span>
              <span className="tabular-nums">{pct}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-fg/10">
              <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}

        <button className="btn-pri justify-center py-2.5" disabled={!user || !items.length || busy}>
          {busy ? "Mengupload…" : "Publikasikan album"}
        </button>
        <p className="muted text-center text-xs">
          Dengan upload, kamu menyatakan punya hak atas foto ini. Konten bajakan atau tidak pantas akan dihapus.
        </p>
      </form>
    </div>
  );
}
