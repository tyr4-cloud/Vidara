"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconCloudUpload, IconPhoto } from "@tabler/icons-react";
import { MAX_UPLOAD_MB, supabase, VIDEO_BUCKET } from "@/lib/supabase";
import { formatTime } from "@/lib/format";
import { deleteVideo } from "@/lib/social";
import ActorInput from "@/components/ActorInput";
import UploadTabs from "@/components/UploadTabs";
import { setVideoPeople } from "@/lib/people";
import type { User } from "@supabase/supabase-js";
import { useCategories } from "@/lib/categories";
import {
  BUNNY_ENABLED,
  MAX_BUNNY_UPLOAD_GB,
  MAX_DURATION_MIN,
  api,
  syncVideo,
  uploadToBunny,
  type UploadTicket,
} from "@/lib/upload";

export default function UploadPage() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [thumb, setThumb] = useState<File | null>(null);
  const [duration, setDuration] = useState(0);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [actors, setActors] = useState<string[]>([]);
  const [category, setCategory] = useState("Lainnya");
  const categories = useCategories();
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "uploading" | "processing">("idle");
  const [progress, setProgress] = useState(0);
  const abortRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!supabase) return setUser(null);
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => () => abortRef.current?.(), []);

  function pick(f: File | undefined) {
    setError(null);
    if (!f) return;
    if (!f.type.startsWith("video/")) return setError("File harus berupa video.");
    const maxBytes = BUNNY_ENABLED ? MAX_BUNNY_UPLOAD_GB * 1024 ** 3 : MAX_UPLOAD_MB * 1024 * 1024;
    if (f.size > maxBytes) {
      return setError(BUNNY_ENABLED ? `Ukuran maksimal ${MAX_BUNNY_UPLOAD_GB} GB.` : `Ukuran maksimal ${MAX_UPLOAD_MB} MB.`);
    }
    setDuration(0);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
  }

  async function submitBunny(f: File) {
    if (!duration) throw new Error("Durasi video belum terbaca. Tunggu preview muncul, lalu coba lagi.");
    if (duration > MAX_DURATION_MIN * 60) throw new Error(`Durasi maksimal ${MAX_DURATION_MIN} menit.`);

    setPhase("uploading");
    const ticket = await api<UploadTicket>("/api/upload/create", { title: title.trim(), description: desc.trim(), category, duration });
    await setVideoPeople(ticket.id, actors).catch(() => {});

    if (thumb && supabase && user) {
      const tpath = `${user.id}/${ticket.id}-thumb.${thumb.name.split(".").pop() || "jpg"}`;
      const t = await supabase.storage.from(VIDEO_BUCKET).upload(tpath, thumb, { contentType: thumb.type });
      if (!t.error) {
        const url = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(tpath).data.publicUrl;
        await supabase.from("videos").update({ thumbnail_url: url }).eq("id", ticket.id);
      }
    }

    const job = uploadToBunny(f, ticket, setProgress);
    abortRef.current = job.abort;
    try {
      await job.promise;
    } catch (err) {
      // Don't leave a half-uploaded "processing" video behind.
      await deleteVideo({ id: ticket.id, bunny_guid: ticket.guid, video_url: "", thumbnail_url: null }).catch(() => {});
      throw new Error(`Upload terputus: ${err instanceof Error ? err.message : "coba lagi"}`);
    }
    abortRef.current = null;

    // Bunny now encodes the resolutions; poll until it's watchable.
    setPhase("processing");
    setProgress(0);
    for (;;) {
      await new Promise((r) => setTimeout(r, 5000));
      const s = await syncVideo(ticket.id).catch(() => null);
      if (!s) continue;
      if (s.status === "ready") return router.push(`/watch/${ticket.id}`);
      if (s.status === "failed") throw new Error(s.error || "Bunny gagal memproses video ini.");
      setProgress(s.progress ?? 0);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !file) return;
    if (!title.trim()) return setError("Judul wajib diisi.");
    setBusy(true);
    setError(null);
    if (BUNNY_ENABLED) {
      try {
        await submitBunny(file);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload gagal.");
        setPhase("idle");
        setBusy(false);
      }
      return;
    }
    try {
      const id = crypto.randomUUID();
      const ext = file.name.split(".").pop() || "mp4";
      const path = `${user.id}/${id}.${ext}`;
      const up = await supabase.storage.from(VIDEO_BUCKET).upload(path, file, { contentType: file.type });
      if (up.error) throw up.error;
      const videoUrl = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(path).data.publicUrl;

      let thumbUrl: string | null = null;
      if (thumb) {
        const tpath = `${user.id}/${id}-thumb.${thumb.name.split(".").pop() || "jpg"}`;
        const t = await supabase.storage.from(VIDEO_BUCKET).upload(tpath, thumb, { contentType: thumb.type });
        if (t.error) throw t.error;
        thumbUrl = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(tpath).data.publicUrl;
      }

      const { error: dbErr } = await supabase.from("videos").insert({
        id,
        title: title.trim(),
        description: desc.trim(),
        video_url: videoUrl,
        thumbnail_url: thumbUrl,
        duration: Math.round(duration),
        category,
        owner_id: user.id,
        channel_name: (user.user_metadata?.channel_name as string) || user.email?.split("@")[0] || "Channel",
      });
      if (dbErr) throw dbErr;
      await setVideoPeople(id, actors).catch(() => {});
      router.push(`/watch/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload gagal.");
      setBusy(false);
    }
  }

  if (user === undefined) return <div className="glass h-64 animate-pulse rounded-2xl" />;

  const blocked = !supabase || !user;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="mb-4 text-xl font-semibold tracking-[-0.035em]">Upload</h1>
      <UploadTabs active="video" />

      {blocked && (
        <div className="glass mb-4 rounded-2xl px-4 py-3 text-sm">
          {!supabase ? (
            <>Mode demo: kamu bisa mencoba pilih video dan melihat preview, tapi menyimpan baru aktif setelah Supabase disambungkan.</>
          ) : (
            <>
              Kamu perlu <Link href="/login" className="text-accent underline">masuk</Link> dulu untuk upload.
            </>
          )}
        </div>
      )}

      <form onSubmit={submit} className="glass flex flex-col gap-4 rounded-2xl p-4 sm:p-6">
        {!preview ? (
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
              pick(e.dataTransfer.files[0]);
            }}
            className={`flex aspect-video flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed transition ${
              drag ? "border-accent bg-accent/10" : "border-fg/20 hover:border-fg/40"
            }`}
          >
            <IconCloudUpload size={48} className="text-accent" />
            <span className="font-semibold">Tarik video ke sini atau klik untuk memilih</span>
            <span className="muted text-xs">
              {BUNNY_ENABLED
                ? `MP4, WebM, MOV · maksimal ${MAX_DURATION_MIN} menit · ${MAX_BUNNY_UPLOAD_GB} GB`
                : `MP4, WebM, MOV · maksimal ${MAX_UPLOAD_MB} MB`}
            </span>
          </button>
        ) : (
          <div>
            <video
              src={preview}
              controls
              className="aspect-video w-full rounded-2xl bg-black"
              onLoadedMetadata={(e) => {
                const d = e.currentTarget.duration;
                setDuration(d);
                if (BUNNY_ENABLED && d > MAX_DURATION_MIN * 60) setError(`Durasi video ${formatTime(d)}. Maksimal ${MAX_DURATION_MIN} menit.`);
              }}
            />
            <div className="muted mt-2 flex justify-between text-xs">
              <span>
                {file?.name} · {((file?.size ?? 0) / 1024 / 1024).toFixed(1)} MB · {formatTime(duration)}
              </span>
              <button
                type="button"
                className="hover:text-fg disabled:opacity-40"
                disabled={busy}
                onClick={() => {
                  setError(null);
                  setFile(null);
                  setPreview(null);
                }}
              >
                Ganti video
              </button>
            </div>
          </div>
        )}
        <input ref={input} type="file" accept="video/*" hidden onChange={(e) => pick(e.target.files?.[0])} />

        <label className="flex flex-col gap-1.5 text-sm">
          Judul
          <input className="field" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul video" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Deskripsi
          <textarea className="field min-h-[100px]" maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ceritakan tentang videomu" />
        </label>
        <div className="flex flex-col gap-1.5 text-sm">
          Aktor
          <ActorInput value={actors} onChange={setActors} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            Kategori
            <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map((c) => (
                <option key={c} className="bg-surface">{c}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            Thumbnail (opsional)
            <span className="field flex cursor-pointer items-center gap-2">
              <IconPhoto size={18} className="muted" />
              <span className="muted truncate">{thumb?.name ?? "Pilih gambar"}</span>
              <input type="file" accept="image/*" hidden onChange={(e) => setThumb(e.target.files?.[0] ?? null)} />
            </span>
          </label>
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        {phase !== "idle" && (
          <div className="rounded-2xl bg-fg/5 p-3">
            <div className="mb-2 flex justify-between text-sm">
              <span>{phase === "uploading" ? "Mengupload ke server video…" : "Sedang diproses (membuat 360p–1080p)…"}</span>
              <span className="tabular-nums">{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-fg/10">
              <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="muted mt-2 text-xs">
              {phase === "uploading"
                ? "Jangan tutup halaman ini. Kalau koneksi terputus sebentar, upload otomatis dilanjutkan."
                : "Upload selesai. Kamu boleh menutup halaman ini; statusnya bisa dicek di Studio."}
            </p>
          </div>
        )}

        <button className="btn-pri justify-center py-2.5" disabled={blocked || !file || busy}>
          {phase === "uploading" ? "Mengupload…" : phase === "processing" ? "Memproses…" : busy ? "Menyimpan…" : "Publikasikan"}
        </button>
        <p className="muted text-center text-xs">
          Dengan upload, kamu menyatakan punya hak atas video ini. Konten bajakan atau tidak pantas akan dihapus.
        </p>
      </form>
    </div>
  );
}
