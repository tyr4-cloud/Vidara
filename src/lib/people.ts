"use client";

import { useEffect, useState } from "react";
import { supabase, VIDEO_BUCKET } from "./supabase";
import type { Video } from "./types";

// Admin-made profiles (not login accounts) that videos list as actors.
export type Person = { slug: string; name: string; bio: string; avatar_url: string | null };

export const SLUG_RE = /^[a-z0-9_]{2,30}$/;

export function toSlug(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 30);
}

export async function listPeople(): Promise<Person[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("people").select("*").order("name");
  if (error) throw error;
  return data as Person[];
}

export function usePeople() {
  const [people, setPeople] = useState<Person[]>([]);
  useEffect(() => {
    listPeople().then(setPeople).catch(() => {});
  }, []);
  return people;
}

export async function getPerson(slug: string): Promise<Person | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from("people").select("*").eq("slug", slug.toLowerCase()).maybeSingle();
  if (error) throw error;
  return data as Person | null;
}

// Videos that list this person as an actor (public ones only).
export async function videosTagging(slug: string): Promise<Video[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("video_people")
    .select("video:videos(*)")
    .eq("person_slug", slug)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data as unknown as { video: Video | null }[])
    .map((r) => r.video)
    .filter((v): v is Video => !!v && !v.hidden && v.status === "ready");
}

export async function getVideoPeople(videoId: string): Promise<Person[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("video_people")
    .select("person:people(*)")
    .eq("video_id", videoId)
    .order("created_at");
  if (error) throw error;
  return (data as unknown as { person: Person | null }[]).map((r) => r.person).filter((p): p is Person => !!p);
}

// Replaces the actor list of a video with exactly these slugs.
export async function setVideoPeople(videoId: string, slugs: string[]) {
  if (!supabase) return;
  const { error: delErr } = await supabase.from("video_people").delete().eq("video_id", videoId);
  if (delErr) throw delErr;
  if (!slugs.length) return;
  const { error } = await supabase.from("video_people").insert(slugs.map((person_slug) => ({ video_id: videoId, person_slug })));
  if (error) throw error;
}

function friendly(err: { code?: string; message: string }) {
  if (err.code === "23505") return new Error("Username itu sudah dipakai.");
  if (err.code === "23514") return new Error("Data tidak valid. Username hanya huruf kecil, angka, dan _ (2–30 karakter).");
  return new Error(err.message);
}

async function uploadAvatar(slug: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Foto profil harus berupa gambar.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Foto profil maksimal 5 MB.");
  const path = `people/${slug}-${Date.now()}.${file.name.split(".").pop() || "jpg"}`;
  const up = await supabase!.storage.from(VIDEO_BUCKET).upload(path, file, { contentType: file.type });
  if (up.error) throw up.error;
  return supabase!.storage.from(VIDEO_BUCKET).getPublicUrl(path).data.publicUrl;
}

async function removeStored(url: string | null) {
  const marker = `/object/public/${VIDEO_BUCKET}/`;
  if (url?.includes(marker)) await supabase!.storage.from(VIDEO_BUCKET).remove([decodeURIComponent(url.split(marker)[1])]);
}

export async function savePerson(
  input: { slug: string; name: string; bio: string },
  avatar: File | null,
  existing: Person | null,
): Promise<Person> {
  if (!supabase) throw new Error("Supabase belum disambungkan");
  const slug = input.slug.trim().toLowerCase();
  const name = input.name.trim();
  if (!name) throw new Error("Nama wajib diisi.");
  if (!SLUG_RE.test(slug)) throw new Error("Username hanya huruf kecil, angka, dan _ (2–30 karakter).");

  let avatar_url = existing?.avatar_url ?? null;
  if (avatar) avatar_url = await uploadAvatar(slug, avatar);

  const row = { name, bio: input.bio.trim(), avatar_url };
  const q = existing
    ? supabase.from("people").update(row).eq("slug", existing.slug).select().single()
    : supabase.from("people").insert({ slug, ...row }).select().single();
  const { data, error } = await q;
  if (error) throw friendly(error);
  if (avatar && existing?.avatar_url) await removeStored(existing.avatar_url).catch(() => {});
  return data as Person;
}

export async function deletePerson(p: Person) {
  if (!supabase) return;
  const { error } = await supabase.from("people").delete().eq("slug", p.slug);
  if (error) throw friendly(error);
  await removeStored(p.avatar_url).catch(() => {});
}

export type PersonStats = { slug: string; name: string; avatar_url: string | null; video_count: number; total_views: number };

export async function listPeopleStats(): Promise<PersonStats[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("people_stats").select("*");
  if (error) throw error;
  return data as PersonStats[];
}

// Renames only the display name; the page address (slug) stays so existing links keep working.
export async function renamePerson(slug: string, name: string) {
  if (!supabase) return;
  const n = name.trim();
  if (!n) throw new Error("Nama wajib diisi.");
  if (n.length > 60) throw new Error("Nama maksimal 60 karakter.");
  const { error } = await supabase.from("people").update({ name: n }).eq("slug", slug);
  if (error) throw error;
}
