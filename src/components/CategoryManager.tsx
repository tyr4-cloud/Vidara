"use client";

import { useEffect, useState } from "react";
import { IconArrowDown, IconArrowUp, IconCheck, IconEdit, IconPlus, IconTrash, IconX } from "@tabler/icons-react";
import {
  FALLBACK_CATEGORY,
  addCategory,
  deleteCategory,
  listCategories,
  renameCategory,
  saveCategoryOrder,
} from "@/lib/categories";

export default function CategoryManager() {
  const [names, setNames] = useState<string[] | null>(null);
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    try {
      setNames((await listCategories()).map((c) => c.name));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat kategori");
      setNames([]);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function run(action: () => Promise<void>, done: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(done);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    }
    setBusy(false);
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return setError("Tulis nama kategori dulu.");
    // New categories go just before "Lainnya", which always stays last.
    const order = (names ?? []).filter((n) => n !== FALLBACK_CATEGORY);
    run(async () => {
      await addCategory(newName, order.length + 1);
      setNewName("");
    }, "Kategori ditambahkan");
  }

  function move(index: number, dir: -1 | 1) {
    if (!names) return;
    const next = [...names];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    setNames(next);
    run(() => saveCategoryOrder(next), "Urutan disimpan");
  }

  function saveRename(oldName: string) {
    if (editValue.trim() === oldName) return setEditing(null);
    run(async () => {
      await renameCategory(oldName, editValue);
      setEditing(null);
    }, "Nama kategori diganti. Video di kategori ini ikut pindah.");
  }

  function remove(name: string) {
    if (!confirm(`Hapus kategori "${name}"? Video di dalamnya dipindah ke "${FALLBACK_CATEGORY}".`)) return;
    run(() => deleteCategory(name), "Kategori dihapus");
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={add} className="flex gap-2">
        <input
          className="field"
          maxLength={30}
          placeholder="Nama kategori baru, misalnya Olahraga"
          value={newName}
          onChange={(e) => {
            setNewName(e.target.value);
            setError(null);
          }}
        />
        <button className="btn-pri shrink-0" disabled={busy}>
          <IconPlus size={16} />
          Tambah
        </button>
      </form>

      {error && <p className="text-sm text-red-500">{error}</p>}
      {notice && <p className="text-sm text-emerald-500">{notice}</p>}

      <div className="glass flex flex-col rounded-2xl p-2">
        {names === null && <div className="h-24 animate-pulse" />}
        {names?.map((name, i) => {
          const locked = name === FALLBACK_CATEGORY;
          return (
            <div key={name} className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-fg/5">
              <span className="muted w-6 text-right text-xs tabular-nums">{i + 1}</span>
              {editing === name ? (
                <>
                  <input
                    className="field !py-1.5"
                    maxLength={30}
                    autoFocus
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveRename(name);
                      if (e.key === "Escape") setEditing(null);
                    }}
                  />
                  <button className="btn !px-2.5" aria-label="Simpan nama" disabled={busy} onClick={() => saveRename(name)}>
                    <IconCheck size={16} />
                  </button>
                  <button className="btn !px-2.5" aria-label="Batal" onClick={() => setEditing(null)}>
                    <IconX size={16} />
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm font-semibold">
                    {name}
                    {locked && <span className="muted ml-2 text-xs font-normal">(cadangan, selalu ada)</span>}
                  </span>
                  <button
                    className="btn !px-2.5"
                    aria-label={`Naikkan ${name}`}
                    disabled={busy || i === 0}
                    onClick={() => move(i, -1)}
                  >
                    <IconArrowUp size={16} />
                  </button>
                  <button
                    className="btn !px-2.5"
                    aria-label={`Turunkan ${name}`}
                    disabled={busy || i === names.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <IconArrowDown size={16} />
                  </button>
                  {!locked && (
                    <>
                      <button
                        className="btn !px-2.5"
                        aria-label={`Ganti nama ${name}`}
                        onClick={() => {
                          setEditing(name);
                          setEditValue(name);
                          setError(null);
                        }}
                      >
                        <IconEdit size={16} />
                      </button>
                      <button
                        className="btn !px-2.5 hover:!bg-red-500/25"
                        aria-label={`Hapus ${name}`}
                        disabled={busy}
                        onClick={() => remove(name)}
                      >
                        <IconTrash size={16} />
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      <p className="muted text-xs">
        Urutan di sini sama dengan urutan di beranda dan pilihan saat upload. Perubahan langsung berlaku untuk semua pengunjung.
      </p>
    </div>
  );
}
