"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  IconCheck,
  IconCursorText,
  IconEdit,
  IconExternalLink,
  IconPhoto,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import Avatar from "./Avatar";
import { deletePerson, listPeople, renamePerson, savePerson, toSlug, type Person } from "@/lib/people";

export default function PeopleManager() {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [editing, setEditing] = useState<Person | "new" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setPeople(await listPeople());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat aktor");
      setPeople([]);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function saveRename(p: Person) {
    if (renameValue.trim() === p.name) return setRenaming(null);
    setBusy(true);
    setError(null);
    try {
      await renamePerson(p.slug, renameValue);
      setRenaming(null);
      setNotice("Nama aktor diganti. Semua video dan halamannya ikut memakai nama baru.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengganti nama");
    }
    setBusy(false);
  }

  async function remove(p: Person) {
    if (!confirm(`Hapus aktor "${p.name}"? Namanya ikut hilang dari semua video.`)) return;
    setError(null);
    try {
      await deletePerson(p);
      setNotice("Aktor dihapus");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menghapus");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="muted max-w-xl text-sm">
          Aktor bukan akun login. Uploader memilihnya di kolom <b className="text-fg">Aktor</b> saat upload atau edit video, dan
          pengunjung bisa membuka halaman profilnya.
        </p>
        <button className="btn-pri" onClick={() => setEditing("new")}>
          <IconPlus size={16} />
          Buat aktor
        </button>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}
      {notice && <p className="text-sm text-emerald-500">{notice}</p>}

      <div className="glass flex flex-col rounded-2xl p-2">
        {people === null && <div className="h-24 animate-pulse" />}
        {people?.length === 0 && <p className="muted py-8 text-center text-sm">Belum ada aktor.</p>}
        {people?.map((p) => (
          <div key={p.slug} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-fg/5">
            <Avatar name={p.name} url={p.avatar_url} size={40} />
            {renaming === p.slug ? (
              <>
                <input
                  className="field !py-1.5"
                  maxLength={60}
                  autoFocus
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveRename(p);
                    if (e.key === "Escape") setRenaming(null);
                  }}
                />
                <button className="btn !px-2.5" aria-label="Simpan nama" disabled={busy} onClick={() => saveRename(p)}>
                  <IconCheck size={16} />
                </button>
                <button className="btn !px-2.5" aria-label="Batal" onClick={() => setRenaming(null)}>
                  <IconX size={16} />
                </button>
              </>
            ) : (
              <>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{p.name}</div>
                  <div className="muted truncate text-xs">
                    /tag/{p.slug}
                    {p.bio && ` · ${p.bio}`}
                  </div>
                </div>
                <Link href={`/tag/${p.slug}`} className="btn !px-2.5" aria-label={`Buka halaman ${p.name}`}>
                  <IconExternalLink size={16} />
                </Link>
                <button
                  className="btn !px-2.5"
                  aria-label={`Ganti nama ${p.name}`}
                  title="Ganti nama"
                  onClick={() => {
                    setRenaming(p.slug);
                    setRenameValue(p.name);
                    setError(null);
                  }}
                >
                  <IconCursorText size={16} />
                </button>
                <button className="btn !px-2.5" aria-label={`Edit ${p.name}`} title="Edit profil" onClick={() => setEditing(p)}>
                  <IconEdit size={16} />
                </button>
              </>
            )}
            <button className="btn !px-2.5 hover:!bg-red-500/25" aria-label={`Hapus ${p.name}`} onClick={() => remove(p)}>
              <IconTrash size={16} />
            </button>
          </div>
        ))}
      </div>

      {editing && (
        <PersonDialog
          person={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setNotice(editing === "new" ? "Aktor dibuat" : "Profil disimpan");
            load();
          }}
        />
      )}
    </div>
  );
}

function PersonDialog({ person, onClose, onSaved }: { person: Person | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(person?.name ?? "");
  const [slug, setSlug] = useState(person?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!person);
  const [bio, setBio] = useState(person?.bio ?? "");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(person?.avatar_url ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await savePerson({ slug, name, bio }, avatar, person);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <form onSubmit={save} className="glass flex w-full max-w-lg flex-col gap-3 rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold">{person ? "Edit aktor" : "Buat aktor"}</h2>

        <label className="flex cursor-pointer items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt="" className="h-16 w-16 rounded-full object-cover" /> : <Avatar name={name || "?"} url={null} size={64} />}
          <span className="btn">
            <IconPhoto size={16} />
            {preview ? "Ganti foto" : "Pilih foto"}
          </span>
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setAvatar(f);
              if (f) setPreview(URL.createObjectURL(f));
            }}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          Nama tampilan
          <input
            className="field"
            maxLength={60}
            value={name}
            placeholder="Budi Santoso"
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(toSlug(e.target.value));
              setError(null);
            }}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Alamat halaman
          <div className="field flex items-center gap-1 !py-0">
            <span className="muted">/tag/</span>
            <input
              className="w-full bg-transparent py-2.5 outline-none disabled:opacity-60"
              maxLength={30}
              value={slug}
              disabled={!!person}
              placeholder="budi_santoso"
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""));
                setSlugTouched(true);
                setError(null);
              }}
            />
          </div>
          <span className="muted text-xs">
            {person ? "Alamat tidak bisa diganti supaya link lama tetap jalan." : "Terisi otomatis dari nama. Huruf kecil, angka, dan _ (2–30 karakter)."}
          </span>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Deskripsi
          <textarea className="field min-h-[110px]" maxLength={2000} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tentang orang ini" />
        </label>

        {error && <p className="text-sm text-red-500">{error}</p>}
        <div className="mt-1 flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>Batal</button>
          <button className="btn-pri" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
        </div>
      </form>
    </div>
  );
}
