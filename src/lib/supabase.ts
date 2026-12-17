import { createClient, SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Null when Supabase isn't configured yet: the app then runs on demo data.
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

export const VIDEO_BUCKET = "videos";
export const MAX_UPLOAD_MB = 50;
