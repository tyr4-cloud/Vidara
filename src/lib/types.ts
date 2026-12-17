export type Video = {
  id: string;
  title: string;
  description: string;
  video_url: string;
  thumbnail_url: string | null;
  duration: number; // seconds
  views: number;
  category: string;
  created_at: string;
  channel_name: string;
  owner_id?: string;
  hidden?: boolean;
  bunny_guid?: string | null;
  status?: "processing" | "ready" | "failed";
  source?: "upload" | "embed" | "file";
  embed_url?: string | null;
  provider?: string | null;
  embed_aspect?: string;
};
