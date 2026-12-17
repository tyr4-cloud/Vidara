"use client";

import type { User } from "@supabase/supabase-js";
import { supabase, VIDEO_BUCKET } from "./supabase";
import type { Person } from "./people";

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
export const PHOTO_ACCEPT = PHOTO_TYPES.join(",");
export const MAX_PHOTO_MB = 50;
export const MAX_PHOTOS = 20;
const THUMB_MAX = 720;

export type Photo = {
  id: string;
  post_id: string;
  url: string;
  thumb_url: string | null;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
  position: number;
};

export type PhotoPost = {
  id: string;
  title: string;
  description: string;
  category: string;
  cover_url: string | null;
  photo_count: number;
  views: number;
  hidden: boolean;
  owner_id: string;
  channel_name: string;
  created_at: string;
  photos?: Photo[];
};

export function checkPhoto(f: File): string | null {
  if (!PHOTO_TYPES.includes(f.type)) return `${f.name}: format tidak didukung. Pakai JPG, PNG, WebP, GIF, atau AVIF.`;
  if (f.size > MAX_PHOTO_MB * 1024 * 1024) return `${f.name}: lebih dari ${MAX_PHOTO_MB} MB.`;
  return null;
}

// Reads the real pixel size and makes a small WebP preview for lists and the filmstrip.
async function prepare(file: File): Promise<{ width: number; height: number; thumb: Blob | null }> {
  const bmp = await createImageBitmap(file);
  const { width, height } = bmp;
  const scale = Math.min(1, THUMB_MAX / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const thumb = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.82));
  return { width, height, thumb };
}

const publicUrl = (path: string) => supabase!.storage.from(VIDEO_BUCKET).getPublicUrl(path).data.publicUrl;

function storagePath(url: string | null) {
  const marker = `/object/public/${VIDEO_BUCKET}/`;
  return url?.includes(marker) ? decodeURIComponent(url.split(marker)[1]) : null;
}

export async function createPhotoPost(
  user: User,
  meta: { title: string; description: string; category: string },
  files: File[],
  actors: string[],
  onProgress: (done: number, total: number) => void,
): Promise<string> {
  if (!supabase) throw new Error("Supabase belum disambungkan");
  const channel_name = (user.user_metadata?.channel_name as string) || user.email?.split("@")[0] || "Channel";

  const { data: post, error } = await supabase
    .from("photo_posts")
    .insert({ ...meta, owner_id: user.id, channel_name })
    .select("id")
    .single();
  if (error) throw error;
  const postId = post.id as string;

  try {
    const rows: Omit<Photo, "id" | "post_id">[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const { width, height, thumb } = await prepare(f);
      const base = `${user.id}/photos/${postId}/${i}-${crypto.randomUUID().slice(0, 8)}`;
      const ext = f.name.split(".").pop()?.toLowerCase() || "jpg";
      const up = await supabase.storage.from(VIDEO_BUCKET).upload(`${base}.${ext}`, f, { contentType: f.type });
      if (up.error) throw new Error(`${f.name}: ${up.error.message}`);
      let thumb_url: string | null = null;
      // GIFs keep their animation by using the original as the preview.
      if (thumb && f.type !== "image/gif") {
        const t = await supabase.storage.from(VIDEO_BUCKET).upload(`${base}-thumb.webp`, thumb, { contentType: "image/webp" });
        if (!t.error) thumb_url = publicUrl(`${base}-thumb.webp`);
      }
      rows.push({ url: publicUrl(`${base}.${ext}`), thumb_url, width, height, size_bytes: f.size, position: i });
      onProgress(i + 1, files.length);
    }

    const { error: pErr } = await supabase.from("photos").insert(rows.map((r) => ({ ...r, post_id: postId })));
    if (pErr) throw pErr;
    await supabase
      .from("photo_posts")
      .update({ cover_url: rows[0].thumb_url ?? rows[0].url, photo_count: rows.length })
      .eq("id", postId);
    if (actors.length) await setPhotoPeople(postId, actors);
    return postId;
  } catch (err) {
    // Don't leave a half-made album behind.
    await deletePhotoPost({ id: postId }).catch(() => {});
    throw err;
  }
}

export async function listPhotoPosts(opts: { owners?: string[]; limit?: number } = {}): Promise<PhotoPost[]> {
  if (!supabase) return [];
  if (opts.owners?.length === 0) return [];
  let q = supabase.from("photo_posts").select("*").gt("photo_count", 0).order("created_at", { ascending: false }).limit(opts.limit ?? 60);
  if (opts.owners) q = q.in("owner_id", opts.owners);
  else q = q.eq("hidden", false);
  const { data, error } = await q;
  if (error) throw error;
  return data as PhotoPost[];
}

export async function getPhotoPost(id: string): Promise<PhotoPost | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from("photo_posts").select("*, photos(*)").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const post = data as PhotoPost;
  post.photos = [...(post.photos ?? [])].sort((a, b) => a.position - b.position);
  return post;
}

export async function addPhotoView(id: string) {
  if (!supabase) return;
  await supabase.rpc("increment_photo_views", { pid: id });
}

export async function deletePhotoPost(post: Pick<PhotoPost, "id">) {
  if (!supabase) return;
  const { data: photos } = await supabase.from("photos").select("url, thumb_url").eq("post_id", post.id);
  const { error } = await supabase.from("photo_posts").delete().eq("id", post.id);
  if (error) throw error;
  const paths = (photos ?? []).flatMap((p) => [storagePath(p.url), storagePath(p.thumb_url)]).filter((p): p is string => !!p);
  if (paths.length) await supabase.storage.from(VIDEO_BUCKET).remove(paths);
}

export async function getPhotoPeople(postId: string): Promise<Person[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("photo_people").select("person:people(*)").eq("post_id", postId).order("created_at");
  if (error) throw error;
  return (data as unknown as { person: Person | null }[]).map((r) => r.person).filter((p): p is Person => !!p);
}

export async function setPhotoPeople(postId: string, slugs: string[]) {
  if (!supabase) return;
  const { error: delErr } = await supabase.from("photo_people").delete().eq("post_id", postId);
  if (delErr) throw delErr;
  if (!slugs.length) return;
  const { error } = await supabase.from("photo_people").insert(slugs.map((person_slug) => ({ post_id: postId, person_slug })));
  if (error) throw error;
}

export async function photosTagging(slug: string): Promise<PhotoPost[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("photo_people")
    .select("post:photo_posts(*)")
    .eq("person_slug", slug)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data as unknown as { post: PhotoPost | null }[])
    .map((r) => r.post)
    .filter((p): p is PhotoPost => !!p && !p.hidden && p.photo_count > 0);
}

export function formatBytes(n: number | null) {
  if (!n) return "";
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`;
}
