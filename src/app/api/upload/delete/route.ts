import { NextResponse } from "next/server";
import { deleteBunnyVideo, userFromRequest } from "@/lib/server";

// Removes the Bunny copy of a video. The caller must own the video or be an admin;
// the browser deletes the database row afterwards (row-level security checks it again).
export async function POST(req: Request) {
  const auth = await userFromRequest(req);
  if (!auth) return NextResponse.json({ error: "Kamu perlu masuk dulu." }, { status: 401 });
  const { id } = await req.json().catch(() => ({ id: null }));

  const { data: row } = await auth.db.from("videos").select("owner_id, bunny_guid").eq("id", id).maybeSingle();
  if (!row) return NextResponse.json({ error: "Video tidak ditemukan." }, { status: 404 });
  const { data: admin } = await auth.db.rpc("is_admin");
  if (row.owner_id !== auth.user.id && !admin) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });

  if (row.bunny_guid) await deleteBunnyVideo(row.bunny_guid);
  return NextResponse.json({ ok: true });
}
