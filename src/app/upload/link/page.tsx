"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { IconLink, IconSearch } from "@tabler/icons-react";
import ActorInput from "@/components/ActorInput";
import EmbedPlayer from "@/components/EmbedPlayer";
import UploadTabs from "@/components/UploadTabs";
import VideoPlayer from "@/components/VideoPlayer";
import { useCategories } from "@/lib/categories";
import type { Resolved } from "@/lib/embed";
import { setVideoPeople } from "@/lib/people";
import { supabase } from "@/lib/supabase";
import { api } from "@/lib/upload";

const PLATFORMS = "YouTube, Shorts, Vimeo, Dailymotion, TikTok, Instagram, Facebook, Twitch, Streamable";

export default function LinkUploadPage() {
  const router = useRouter();
  const categories = useCategories();
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [input, setInput] = useState("");
  const [found, setFound] = useState<Resolved | null>(null);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("Lainnya");
  const [actors, setActors] = useState<string[]>([]);
  const [rights, setRights] = useState(false);
  const [looking, setLooking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return setUser(null);
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return setError("Tempel link video atau kode embed dulu.");
    setLooking(true);
    setError(null);
    setFound(null);
    try {
      const r = await api<Resolved>("/api/embed/resolve", { input });
      setFound(r);
      setTitle((t) => t || r.title || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Link tidak bisa dibaca.");
    }
    setLooking(false);
  }

  async function save() {
    if (!user || !found || !supabase) return;
    if (!title.trim()) return setError("Judul wajib diisi.");
    if (!rights) return setError("Centang pernyataan hak tayang dulu.");
    setBusy(true);
    setError(null);
    try {
      const { data, error: dbErr } = await supabase
        .from("videos")
        .insert({
          title: title.trim().slice(0, 100),
          description: desc.trim(),
          category,
          video_url: found.kind === "file" ? found.src : found.pageUrl,
          embed_url: found.kind === "iframe" ? found.src : null,
          source: found.kind === "file" ? "file" : "embed",
          provider: found.provider,
          embed_aspect: found.aspect,
          thumbnail_url: found.thumbnail,
          duration: 0,
          status: "ready",
          owner_id: user.id,
          channel_name: (user.user_metadata?.channel_name as string) || user.email?.split("@")[0] || "Channel",
        })
        .select("id")
        .single();
      if (dbErr) throw dbErr;
      await setVideoPeople(data.id, actors).catch(() => {});
      router.push(`/watch/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
      setBusy(false);
    }
  }

  if (user === undefined) return <div className="glass h-64 animate-pulse rounded-2xl" />;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="mb-4 text-xl font-semibold tracking-[-0.035em]">Upload</h1>
      <UploadTabs active="link" />

      {!user && (
        <div className="glass mb-4 rounded-2xl px-4 py-3 text-sm">
          Kamu perlu <Link href="/login" className="text-accent underline">masuk</Link> dulu.
        </div>
      )}

      <div className="glass flex flex-col gap-4 rounded-2xl p-4 sm:p-6">
        <form onSubmit={lookup} className="flex flex-col gap-2">
          <label className="text-sm font-semibold">Link video atau kode embed</label>
          <div className="flex gap-2">
            <div className="field flex items-center gap-2 !py-0">
              <IconLink size={18} className="muted shrink-0" />
              <input
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setError(null);
                }}
                placeholder="https://youtu.be/…  atau  <iframe src=…>"
                className="w-full bg-transparent py-2.5 text-sm outline-none"
              />
            </div>
            <button className="btn-pri shrink-0" disabled={!user || looking}>
              <IconSearch size={16} />
              {looking ? "Membaca…" : "Ambil"}
            </button>
          </div>
          <p className="muted text-xs">
            Dikenali otomatis: {PLATFORMS}. Situs lain bisa dipakai kalau menyediakan pemutar embed resmi, atau tempel kode dari tombol
            &quot;Embed&quot;/&quot;Sematkan&quot; di situsnya. Link file .mp4 / .webm / .m3u8 diputar dengan player Vidara.
          </p>
        </form>

        {error && <p className="text-sm text-red-500">{error}</p>}

        {found && (
          <>
            <div>
              <div className="muted mb-2 text-xs">
                Pratinjau · sumber: <b className="text-fg">{found.provider}</b>
                {found.author && ` · ${found.author}`}
              </div>
              {found.kind === "file" ? (
                <VideoPlayer id="preview-link" src={found.src} poster={found.thumbnail} />
              ) : (
                <EmbedPlayer src={found.src} aspect={found.aspect} title={title || "Pratinjau"} />
              )}
            </div>

            <label className="flex flex-col gap-1.5 text-sm">
              Judul
              <input className="field" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul video" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              Deskripsi
              <textarea className="field min-h-[90px]" maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} />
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
            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={rights}
                onChange={(e) => {
                  setRights(e.target.checked);
                  setError(null);
                }}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--accent))]"
              />
              <span>
                Video ini milik saya, atau dibagikan pemiliknya lewat fitur embed resmi. Saya tidak menautkan konten bajakan.
              </span>
            </label>
            <button className="btn-pri justify-center py-2.5" disabled={busy} onClick={save}>
              {busy ? "Menyimpan…" : "Publikasikan"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
