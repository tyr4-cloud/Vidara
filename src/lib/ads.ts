"use client";

import { supabase } from "./supabase";

export type AdSlotKey =
  | "global"
  | "home_banner"
  | "home_banner_mobile"
  | "watch_below"
  | "watch_below_mobile"
  | "watch_sidebar"
  | "ads_txt";

// Slots that have a phone-only variant ("<slot>_mobile").
export const MOBILE_VARIANT: Partial<Record<AdSlotKey, AdSlotKey>> = {
  home_banner: "home_banner_mobile",
  watch_below: "watch_below_mobile",
};
export const MOBILE_QUERY = "(max-width: 767px)";
export type AdSlotRow = { key: AdSlotKey; code: string; enabled: boolean };

export const SLOT_INFO: Record<AdSlotKey, { title: string; help: string }> = {
  global: {
    title: "Skrip global (seluruh situs)",
    help: "Untuk iklan yang dipasang sekali per halaman: Social Bar / Popunder (Adsterra), MultiTag / In-Page Push (Monetag), OnClick / Push (PropellerAds).",
  },
  home_banner: {
    title: "Banner beranda",
    help: "Banner di antara bagian Populer dan Kategori. Cocok untuk banner 728×90 atau native banner.",
  },
  home_banner_mobile: {
    title: "Banner beranda (HP)",
    help: "Menggantikan banner beranda di layar HP. Cocok untuk Banner 320×50 atau 300×250. Kalau kosong, banner desktop dikecilkan otomatis.",
  },
  watch_below: {
    title: "Banner di bawah video",
    help: "Muncul di halaman tonton, di bawah deskripsi dan di atas komentar. Cocok untuk 728×90 / 468×60 / native.",
  },
  watch_below_mobile: {
    title: "Banner di bawah video (HP)",
    help: "Menggantikan banner di bawah video di layar HP. Cocok untuk 320×50 / 300×250 / native.",
  },
  watch_sidebar: {
    title: "Banner samping video",
    help: "Di atas daftar \"Berikutnya\" pada halaman tonton. Cocok untuk 300×250.",
  },
  ads_txt: {
    title: "Isi file ads.txt",
    help: "Teks yang diberikan jaringan iklan untuk file /ads.txt (bukan kode HTML). Satu baris per entri.",
  },
};

// Pages where ads never show.
export const NO_AD_PATHS = ["/admin", "/studio", "/upload", "/login"];

let cache: Promise<AdSlotRow[]> | null = null;

export function loadSlots(fresh = false): Promise<AdSlotRow[]> {
  if (!supabase) return Promise.resolve([]);
  if (!cache || fresh) {
    cache = Promise.resolve(supabase.from("ad_slots").select("key, code, enabled"))
      .then(({ data, error }) => {
        if (error) throw error;
        return data as AdSlotRow[];
      })
      .catch(() => []);
  }
  return cache;
}

export async function saveSlot(key: AdSlotKey, code: string, enabled: boolean) {
  if (!supabase) return;
  const { error } = await supabase
    .from("ad_slots")
    .update({ code, enabled, updated_at: new Date().toISOString() })
    .eq("key", key);
  if (error) throw error;
  cache = null;
}

// Inserts ad HTML so that its <script> tags actually run (innerHTML would leave them inert).
export function injectHtml(target: HTMLElement, html: string) {
  const fragment = document.createRange().createContextualFragment(html);
  target.appendChild(fragment);
}
