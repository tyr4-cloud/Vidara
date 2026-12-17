import type { User } from "@supabase/supabase-js";
import { supabase, VIDEO_BUCKET } from "./supabase";
import type { Video } from "./types";
import { api } from "./upload";

export type Comment = {
  id: string;
  video_id: string;
  user_id: string;
  user_name: string;
  body: string;
  created_at: string;
};

export type Report = {
  id: string;
  reason: string;
  created_at: string;
  video: Pick<Video, "id" | "title" | "channel_name" | "video_url" | "thumbnail_url" | "owner_id" | "hidden" | "bunny_guid"> | null;
};

export async function currentUser(): Promise<User | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user;
}

export function displayName(user: User) {
  return (user.user_metadata?.channel_name as string) || user.email?.split("@")[0] || "Pengguna";
}

// Likes
export async function getLikes(videoId: string, userId?: string) {
  if (!supabase) return { count: 0, liked: false };
  const { count } = await supabase.from("likes").select("*", { count: "exact", head: true }).eq("video_id", videoId);
  let liked = false;
  if (userId) {
    const { data } = await supabase.from("likes").select("video_id").eq("video_id", videoId).eq("user_id", userId).maybeSingle();
    liked = !!data;
  }
  return { count: count ?? 0, liked };
}

export async function setLike(videoId: string, userId: string, like: boolean) {
  if (!supabase) return;
  const q = like
    ? supabase.from("likes").insert({ video_id: videoId, user_id: userId })
    : supabase.from("likes").delete().eq("video_id", videoId).eq("user_id", userId);
  const { error } = await q;
  if (error) throw error;
}

// Subscriptions
export async function getSubs(channelId: string, userId?: string) {
  if (!supabase) return { count: 0, subscribed: false };
  const { count } = await supabase.from("subscriptions").select("*", { count: "exact", head: true }).eq("channel_id", channelId);
  let subscribed = false;
  if (userId) {
    const { data } = await supabase
      .from("subscriptions")
      .select("channel_id")
      .eq("channel_id", channelId)
      .eq("subscriber_id", userId)
      .maybeSingle();
    subscribed = !!data;
  }
  return { count: count ?? 0, subscribed };
}

export async function setSub(channelId: string, userId: string, sub: boolean) {
  if (!supabase) return;
  const q = sub
    ? supabase.from("subscriptions").insert({ channel_id: channelId, subscriber_id: userId })
    : supabase.from("subscriptions").delete().eq("channel_id", channelId).eq("subscriber_id", userId);
  const { error } = await q;
  if (error) throw error;
}

export async function subscribedChannelIds(userId: string): Promise<string[]> {
  if (!supabase) return [];
  const { data } = await supabase.from("subscriptions").select("channel_id").eq("subscriber_id", userId);
  return (data ?? []).map((r) => r.channel_id as string);
}

// Comments
export async function listComments(videoId: string): Promise<Comment[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("comments")
    .select("*")
    .eq("video_id", videoId)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return data as Comment[];
}

export async function addComment(videoId: string, user: User, body: string): Promise<Comment> {
  if (!supabase) throw new Error("Supabase belum disambungkan");
  const { data, error } = await supabase
    .from("comments")
    .insert({ video_id: videoId, user_id: user.id, user_name: displayName(user), body })
    .select()
    .single();
  if (error) throw error;
  return data as Comment;
}

export async function deleteComment(id: string) {
  if (!supabase) return;
  const { error } = await supabase.from("comments").delete().eq("id", id);
  if (error) throw error;
}

// Watch later
export async function isSaved(videoId: string, userId: string) {
  if (!supabase) return false;
  const { data } = await supabase.from("watch_later").select("video_id").eq("video_id", videoId).eq("user_id", userId).maybeSingle();
  return !!data;
}

export async function setSaved(videoId: string, userId: string, save: boolean) {
  if (!supabase) return;
  const q = save
    ? supabase.from("watch_later").insert({ video_id: videoId, user_id: userId })
    : supabase.from("watch_later").delete().eq("video_id", videoId).eq("user_id", userId);
  const { error } = await q;
  if (error) throw error;
}

export async function listSaved(userId: string): Promise<Video[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("watch_later")
    .select("video:videos(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as unknown as { video: Video | null }[]).map((r) => r.video).filter((v): v is Video => !!v);
}

// Editing own videos
export async function updateVideo(
  v: Video,
  changes: { title: string; description: string; category: string },
  newThumb?: File | null,
): Promise<Video> {
  if (!supabase) throw new Error("Supabase belum disambungkan");
  let thumbnail_url = v.thumbnail_url;
  if (newThumb && v.owner_id) {
    const path = `${v.owner_id}/${v.id}-thumb-${Date.now()}.${newThumb.name.split(".").pop() || "jpg"}`;
    const up = await supabase.storage.from(VIDEO_BUCKET).upload(path, newThumb, { contentType: newThumb.type });
    if (up.error) throw up.error;
    const old = v.thumbnail_url;
    thumbnail_url = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(path).data.publicUrl;
    const marker = `/object/public/${VIDEO_BUCKET}/`;
    if (old?.includes(marker)) await supabase.storage.from(VIDEO_BUCKET).remove([decodeURIComponent(old.split(marker)[1])]);
  }
  const { data, error } = await supabase
    .from("videos")
    .update({ ...changes, thumbnail_url })
    .eq("id", v.id)
    .select()
    .single();
  if (error) throw error;
  return data as Video;
}

// Reports and admin
export async function reportVideo(videoId: string, userId: string, reason: string) {
  if (!supabase) return;
  const { error } = await supabase.from("reports").insert({ video_id: videoId, user_id: userId, reason });
  if (error?.code === "23505") throw new Error("Kamu sudah melaporkan video ini.");
  if (error) throw error;
}

export async function setHidden(videoId: string, hidden: boolean) {
  if (!supabase) return;
  const { error } = await supabase.from("videos").update({ hidden }).eq("id", videoId);
  if (error) throw error;
}

export async function isAdmin(): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase.rpc("is_admin");
  return !!data;
}

export async function listReports(): Promise<Report[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("reports")
    .select("id, reason, created_at, video:videos(id, title, channel_name, video_url, thumbnail_url, owner_id, hidden, bunny_guid)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as unknown as Report[];
}

export async function dismissReport(id: string) {
  if (!supabase) return;
  const { error } = await supabase.from("reports").delete().eq("id", id);
  if (error) throw error;
}

// Removes the video row (cascades likes, comments, reports) and its stored files, including the Bunny copy.
export async function deleteVideo(v: Pick<Video, "id" | "video_url" | "thumbnail_url" | "bunny_guid">) {
  if (!supabase) return;
  if (v.bunny_guid) await api("/api/upload/delete", { id: v.id });
  const { error } = await supabase.from("videos").delete().eq("id", v.id);
  if (error) throw error;
  const marker = `/object/public/${VIDEO_BUCKET}/`;
  const paths = [v.video_url, v.thumbnail_url]
    .filter((u): u is string => !!u && u.includes(marker))
    .map((u) => decodeURIComponent(u.split(marker)[1]));
  if (paths.length) await supabase.storage.from(VIDEO_BUCKET).remove(paths);
}
