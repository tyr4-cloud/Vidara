import "server-only";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const LIBRARY_ID = process.env.NEXT_PUBLIC_BUNNY_LIBRARY_ID ?? "";
const CDN_HOST = process.env.NEXT_PUBLIC_BUNNY_CDN_HOST ?? "";
const API_KEY = process.env.BUNNY_API_KEY ?? "";
const API = `https://video.bunnycdn.com/library/${LIBRARY_ID}`;

export const MAX_DURATION_SEC = 60 * 60;

export function bunnyConfigured() {
  return !!(LIBRARY_ID && CDN_HOST && API_KEY);
}

// Supabase client acting as the caller, so row-level security still applies.
export async function userFromRequest(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });
  const { data } = await db.auth.getUser(token);
  return data.user ? { user: data.user, db } : null;
}

async function bunny(path: string, init: RequestInit = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { AccessKey: API_KEY, accept: "application/json", "content-type": "application/json", ...init.headers },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Bunny ${res.status}: ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

export async function createBunnyVideo(title: string): Promise<string> {
  const v = await bunny("/videos", { method: "POST", body: JSON.stringify({ title }) });
  return v.guid as string;
}

export type BunnyVideo = { status: number; length: number; encodeProgress: number };

export function getBunnyVideo(guid: string): Promise<BunnyVideo> {
  return bunny(`/videos/${guid}`);
}

export async function deleteBunnyVideo(guid: string) {
  await bunny(`/videos/${guid}`, { method: "DELETE" });
}

// Signature that lets the browser upload one video straight to Bunny via TUS without seeing the API key.
export function tusSignature(guid: string, validForSec = 24 * 3600) {
  const expires = Math.floor(Date.now() / 1000) + validForSec;
  const signature = createHash("sha256").update(`${LIBRARY_ID}${API_KEY}${expires}${guid}`).digest("hex");
  return { libraryId: LIBRARY_ID, expires, signature };
}

export const hlsUrl = (guid: string) => `https://${CDN_HOST}/${guid}/playlist.m3u8`;
export const thumbUrl = (guid: string) => `https://${CDN_HOST}/${guid}/thumbnail.jpg`;
