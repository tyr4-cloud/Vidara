// Serves /ads.txt from the "ads_txt" ad slot so admins can update it without a redeploy.
export const revalidate = 300;

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let body = "";
  if (url && key) {
    const res = await fetch(`${url}/rest/v1/ad_slots?key=eq.ads_txt&enabled=eq.true&select=code`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: 300 },
    }).catch(() => null);
    const rows = (await res?.json().catch(() => [])) as { code: string }[] | undefined;
    body = rows?.[0]?.code ?? "";
  }
  return new Response(body.trim() + "\n", { headers: { "content-type": "text/plain; charset=utf-8" } });
}
