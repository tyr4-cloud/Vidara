"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase";

// Fallback when Supabase isn't configured or the request fails; the real list lives in the
// "categories" table and is managed by admins at /admin.
export const CATEGORIES = ["Game", "Musik", "Tutorial", "Vlog", "Animasi", "Film", "Klip", "Lainnya"];
export const FALLBACK_CATEGORY = "Lainnya";

export type Category = { name: string; position: number };

export async function listCategories(): Promise<Category[]> {
  if (!supabase) return CATEGORIES.map((name, i) => ({ name, position: i }));
  const { data, error } = await supabase.from("categories").select("name, position").order("position").order("name");
  if (error) throw error;
  return data as Category[];
}

export function useCategories(): string[] {
  const [list, setList] = useState<string[]>(CATEGORIES);
  useEffect(() => {
    listCategories()
      .then((c) => c.length && setList(c.map((x) => x.name)))
      .catch(() => {});
  }, []);
  return list;
}

function clean(name: string) {
  const n = name.trim().replace(/\s+/g, " ");
  if (!n) throw new Error("Nama kategori wajib diisi.");
  if (n.length > 30) throw new Error("Nama kategori maksimal 30 karakter.");
  return n;
}

function friendly(err: { code?: string; message: string }): Error {
  if (err.code === "23505") return new Error("Kategori dengan nama itu sudah ada.");
  return new Error(err.message);
}

export async function addCategory(name: string, position: number) {
  if (!supabase) return;
  const { error } = await supabase.from("categories").insert({ name: clean(name), position });
  if (error) throw friendly(error);
}

export async function renameCategory(oldName: string, newName: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc("rename_category", { old_name: oldName, new_name: clean(newName) });
  if (error) throw friendly(error);
}

export async function deleteCategory(name: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc("delete_category", { cat: name });
  if (error) throw friendly(error);
}

// Saves the given order as positions 1..n.
export async function saveCategoryOrder(names: string[]) {
  if (!supabase) return;
  const results = await Promise.all(
    names.map((name, i) => supabase!.from("categories").update({ position: i + 1 }).eq("name", name)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw friendly(failed.error);
}
