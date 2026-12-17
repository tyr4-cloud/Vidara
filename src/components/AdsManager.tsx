"use client";

import { useEffect, useState } from "react";
import { SLOT_INFO, loadSlots, saveSlot, type AdSlotKey, type AdSlotRow } from "@/lib/ads";

const ORDER: AdSlotKey[] = [
  "global",
  "home_banner",
  "home_banner_mobile",
  "watch_below",
  "watch_below_mobile",
  "watch_sidebar",
  "ads_txt",
];

export default function AdsManager() {
  const [rows, setRows] = useState<Record<string, AdSlotRow> | null>(null);

  useEffect(() => {
    loadSlots(true).then((list) => setRows(Object.fromEntries(list.map((r) => [r.key, r]))));
  }, []);

  if (!rows) return <div className="h-40 animate-pulse rounded-2xl bg-surface-2" />;

  return (
    <div className="flex flex-col gap-4">
      <div className="glass rounded-2xl p-4 text-sm leading-relaxed">
        <p className="mb-2 font-semibold">Cara pakai</p>
        <ol className="muted list-decimal space-y-1 pl-5">
          <li>Buat zona/iklan di dashboard Adsterra, Monetag, atau PropellerAds, lalu salin kodenya.</li>
          <li>Tempel kodenya di slot yang cocok di bawah, centang <b className="text-fg">Aktif</b>, lalu <b className="text-fg">Simpan</b>.</li>
          <li>Iklan tampil untuk semua pengunjung, kecuali di halaman Admin, Studio, Upload, dan Login.</li>
        </ol>
        <p className="mt-2 text-amber-600 dark:text-amber-400">
          Hindari format popunder/redirect yang agresif: bisa membuat situs ditandai berbahaya oleh browser dan membuat pengunjung pergi.
          Jangan pasang terlalu banyak jaringan sekaligus di slot yang sama.
        </p>
      </div>

      {ORDER.map((key) =>
        rows[key] ? <SlotEditor key={key} row={rows[key]} /> : null,
      )}
    </div>
  );
}

function SlotEditor({ row }: { row: AdSlotRow }) {
  const info = SLOT_INFO[row.key];
  const [code, setCode] = useState(row.code);
  const [enabled, setEnabled] = useState(row.enabled);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = code !== row.code || enabled !== row.enabled;

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      await saveSlot(row.key, code, enabled);
      row.code = code;
      row.enabled = enabled;
      setMsg({ ok: true, text: "Tersimpan. Muat ulang halaman untuk melihat hasilnya." });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Gagal menyimpan" });
    }
    setBusy(false);
  }

  return (
    <section className="glass flex flex-col gap-2 rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{info.title}</h3>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" />
          Aktif
        </label>
      </div>
      <p className="muted text-xs">{info.help}</p>
      <textarea
        className="field min-h-[110px] font-mono text-xs"
        spellCheck={false}
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          setMsg(null);
        }}
        placeholder={row.key === "ads_txt" ? "contoh: example.com, 12345, DIRECT" : '<script src="..."></script>'}
      />
      <div className="flex items-center justify-end gap-3">
        {msg && <span className={`text-xs ${msg.ok ? "text-emerald-500" : "text-red-500"}`}>{msg.text}</span>}
        <button className="btn-pri" disabled={busy || !dirty} onClick={save}>
          {busy ? "Menyimpan…" : "Simpan"}
        </button>
      </div>
    </section>
  );
}
