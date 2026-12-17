import type { Video } from "./types";

// Demo videos: open-licensed films (Blender Foundation, MDN CC0 samples, Mux test stream).
const day = 86400000;
const ago = (d: number) => new Date(Date.now() - d * day).toISOString();

export const MOCK_VIDEOS: Video[] = [
  { id: "1", title: "Big Buck Bunny", description: "Film animasi pendek open-source dari Blender Foundation.", video_url: "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.720p.vp9.webm", thumbnail_url: null, duration: 635, views: 12400, category: "Animasi", created_at: ago(2), channel_name: "Blender Studio" },
  { id: "2", title: "Sintel (trailer)", description: "Kisah seorang gadis yang mencari naga kecilnya.", video_url: "https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4", thumbnail_url: null, duration: 52, views: 51200, category: "Film", created_at: ago(4), channel_name: "Blender Studio" },
  { id: "3", title: "Streaming HLS (tes adaptif)", description: "Contoh video streaming HLS (.m3u8) dengan beberapa resolusi.", video_url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8", thumbnail_url: null, duration: 635, views: 30100, category: "Tutorial", created_at: ago(7), channel_name: "Tes Streaming" },
  { id: "4", title: "Bunga mekar", description: "Klip pendek bunga mekar (CC0).", video_url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4", thumbnail_url: null, duration: 5, views: 4100, category: "Klip", created_at: ago(0.2), channel_name: "Demo Klip" },
  { id: "5", title: "Jumat sore", description: "Klip pendek suasana sore (CC0).", video_url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4", thumbnail_url: null, duration: 0, views: 7000, category: "Klip", created_at: ago(1), channel_name: "Demo Klip" },
];
