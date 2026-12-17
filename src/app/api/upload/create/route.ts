import { NextResponse } from "next/server";
import {
  MAX_DURATION_SEC,
  bunnyConfigured,
  createBunnyVideo,
  deleteBunnyVideo,
  hlsUrl,
  tusSignature,
  userFromRequest,
} from "@/lib/server";

// Creates the Bunny video + the database row, and returns a short-lived TUS upload signature.
export async function POST(req: Request) {
  if (!bunnyConfigured()) return NextResponse.json({ error: "Bunny Stream belum dikonfigurasi." }, { status: 503 });
  const auth = await userFromRequest(req);
  if (!auth) return NextResponse.json({ error: "Kamu perlu masuk dulu." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const title = String(body?.title ?? "").trim().slice(0, 100);
  const description = String(body?.description ?? "").trim().slice(0, 2000);
  const { data: cat } = await auth.db.from("categories").select("name").eq("name", String(body?.category ?? "")).maybeSingle();
  const category = cat?.name ?? "Lainnya";
  const duration = Number(body?.duration);
  if (!title) return NextResponse.json({ error: "Judul wajib diisi." }, { status: 400 });
  if (!isFinite(duration) || duration <= 0) return NextResponse.json({ error: "Durasi video tidak terbaca." }, { status: 400 });
  if (duration > MAX_DURATION_SEC) return NextResponse.json({ error: "Durasi maksimal 60 menit." }, { status: 400 });

  const { user, db } = auth;
  const guid = await createBunnyVideo(title);
  const channel_name = (user.user_metadata?.channel_name as string) || user.email?.split("@")[0] || "Channel";
  const { data, error } = await db
    .from("videos")
    .insert({
      title,
      description,
      category,
      duration: Math.round(duration),
      video_url: hlsUrl(guid),
      thumbnail_url: null,
      bunny_guid: guid,
      status: "processing",
      owner_id: user.id,
      channel_name,
    })
    .select("id")
    .single();
  if (error) {
    await deleteBunnyVideo(guid).catch(() => {});
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ id: data.id, guid, ...tusSignature(guid) });
}
