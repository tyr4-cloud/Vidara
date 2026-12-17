import { supabase } from "./supabase";
import { MOCK_VIDEOS } from "./mock";
import type { Video } from "./types";

export async function listVideos(
  opts: { search?: string; category?: string; owners?: string[] } = {},
): Promise<Video[]> {
  const q = opts.search?.trim().toLowerCase();
  const cat = opts.category && opts.category !== "Semua" ? opts.category : undefined;

  if (!supabase) {
    if (opts.owners) return [];
    return MOCK_VIDEOS.filter(
      (v) => (!q || v.title.toLowerCase().includes(q)) && (!cat || v.category === cat),
    );
  }

  if (opts.owners?.length === 0) return [];
  let query = supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(60);
  if (q) query = query.ilike("title", `%${q.replace(/[%_]/g, "")}%`);
  if (cat) query = query.eq("category", cat);
  // Public feeds never show hidden videos, even to admins; channel/studio lists do.
  if (opts.owners) query = query.in("owner_id", opts.owners);
  else query = query.eq("hidden", false).eq("status", "ready");
  const { data, error } = await query;
  if (error) throw error;
  return data as Video[];
}

export async function getVideo(id: string): Promise<Video | null> {
  if (!supabase) return MOCK_VIDEOS.find((v) => v.id === id) ?? null;
  const { data, error } = await supabase.from("videos").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Video | null;
}

export async function addView(id: string) {
  if (!supabase) return;
  await supabase.rpc("increment_views", { vid: id });
}
