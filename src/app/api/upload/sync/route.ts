import { NextResponse } from "next/server";
import { MAX_DURATION_SEC, deleteBunnyVideo, getBunnyVideo, thumbUrl, userFromRequest } from "@/lib/server";

// Bunny statuses: 0 created, 1 uploaded, 2 processing, 3 transcoding, 4 finished, 5 error, 6 upload failed.
// Polled by the owner's browser; updates the row once Bunny finishes encoding.
export async function POST(req: Request) {
  const auth = await userFromRequest(req);
  if (!auth) return NextResponse.json({ error: "Kamu perlu masuk dulu." }, { status: 401 });
  const { id } = await req.json().catch(() => ({ id: null }));

  const { data: row } = await auth.db
    .from("videos")
    .select("id, owner_id, bunny_guid, status, thumbnail_url")
    .eq("id", id)
    .maybeSingle();
  if (!row?.bunny_guid || row.owner_id !== auth.user.id) {
    return NextResponse.json({ error: "Video tidak ditemukan." }, { status: 404 });
  }
  if (row.status !== "processing") return NextResponse.json({ status: row.status, progress: 100 });

  const v = await getBunnyVideo(row.bunny_guid);

  if (v.status === 4 && v.length > MAX_DURATION_SEC + 60) {
    await deleteBunnyVideo(row.bunny_guid).catch(() => {});
    await auth.db.from("videos").update({ status: "failed" }).eq("id", row.id);
    return NextResponse.json({ status: "failed", error: "Durasi melebihi 60 menit." });
  }
  if (v.status === 4) {
    await auth.db
      .from("videos")
      .update({ status: "ready", duration: Math.round(v.length), thumbnail_url: row.thumbnail_url ?? thumbUrl(row.bunny_guid) })
      .eq("id", row.id);
    return NextResponse.json({ status: "ready", progress: 100 });
  }
  if (v.status === 5 || v.status === 6) {
    await auth.db.from("videos").update({ status: "failed" }).eq("id", row.id);
    return NextResponse.json({ status: "failed" });
  }
  return NextResponse.json({ status: "processing", progress: v.encodeProgress ?? 0, bunnyStatus: v.status });
}
