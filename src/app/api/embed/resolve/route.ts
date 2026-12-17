import { NextResponse } from "next/server";
import { extractIframeSrc, parseKnown, toUrl, type Aspect, type Parsed, type Resolved } from "@/lib/embed";
import { userFromRequest } from "@/lib/server";

// Refuse addresses on this machine or a private network (the server fetches what users paste).
function isPrivateHost(h: string) {
  const host = h.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local")) return true;
  if (/^(127\.|10\.|0\.|169\.254\.|192\.168\.)/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
  if (host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80")) return true;
  return false;
}

async function fetchText(url: string, max = 1_500_000): Promise<string | null> {
  const u = toUrl(url);
  if (!u || isPrivateHost(u.hostname)) return null;
  try {
    const res = await fetch(u, {
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; VidaraBot/1.0; +https://vidara-tau.vercel.app)", accept: "text/html,application/json" },
      cache: "no-store",
    });
    if (!res.ok || isPrivateHost(new URL(res.url).hostname)) return null;
    const text = await res.text();
    return text.slice(0, max);
  } catch {
    return null;
  }
}

function meta(html: string, ...names: string[]): string | null {
  for (const n of names) {
    const re = new RegExp(`<meta[^>]+(?:property|name)\\s*=\\s*["']${n}["'][^>]*>`, "i");
    const tag = html.match(re)?.[0];
    const content = tag?.match(/content\s*=\s*["']([^"']*)["']/i)?.[1];
    if (content) return content.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  }
  return null;
}

function aspectFrom(w?: string | null, h?: string | null): Aspect {
  const W = Number(w);
  const H = Number(h);
  if (!W || !H) return "16/9";
  const r = W / H;
  if (r < 0.7) return "9/16";
  if (r < 0.9) return "4/5";
  if (r < 1.2) return "1/1";
  return "16/9";
}

// Any other site: use the player it officially declares for embedding (twitter:player / og:video).
async function fromPage(pageUrl: string): Promise<Resolved | null> {
  const html = await fetchText(pageUrl);
  if (!html) return null;
  const base = new URL(pageUrl);
  const abs = (v: string | null) => (v ? new URL(v, base).toString() : null);
  const title = meta(html, "og:title", "twitter:title") || html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() || "";
  const thumbnail = abs(meta(html, "og:image", "twitter:image"));
  const author = meta(html, "og:site_name", "author");

  const player = abs(meta(html, "twitter:player"));
  if (player?.startsWith("https://")) {
    return {
      kind: "iframe",
      provider: base.hostname.replace(/^www\./, ""),
      src: player,
      aspect: aspectFrom(meta(html, "twitter:player:width"), meta(html, "twitter:player:height")),
      pageUrl,
      title,
      thumbnail,
      author,
    };
  }
  const video = abs(meta(html, "og:video:secure_url", "og:video:url", "og:video"));
  const type = meta(html, "og:video:type") || "";
  if (video?.startsWith("https://")) {
    const isFile = /video\/|mpegurl/i.test(type) || /\.(mp4|webm|m3u8|mov)(\?|$)/i.test(video);
    return {
      kind: isFile ? "file" : "iframe",
      provider: base.hostname.replace(/^www\./, ""),
      src: video,
      aspect: aspectFrom(meta(html, "og:video:width"), meta(html, "og:video:height")),
      pageUrl,
      title,
      thumbnail,
      author,
    };
  }
  return null;
}

async function withOembed(p: Parsed): Promise<Resolved> {
  const out: Resolved = { ...p, title: "", thumbnail: null, author: null };
  if (p.oembed) {
    const txt = await fetchText(p.oembed, 200_000);
    try {
      const j = txt ? JSON.parse(txt) : null;
      if (j) {
        out.title = j.title || "";
        out.thumbnail = j.thumbnail_url || null;
        out.author = j.author_name || null;
      }
    } catch {}
  }
  if (!out.title && p.kind === "iframe" && !p.oembed) {
    // Platforms without public oEmbed: try the page's Open Graph tags for a title and thumbnail.
    const page = await fromPage(p.pageUrl).catch(() => null);
    if (page) {
      out.title = page.title;
      out.thumbnail = page.thumbnail;
      out.author = page.author;
    }
  }
  return out;
}

export async function POST(req: Request) {
  const auth = await userFromRequest(req);
  if (!auth) return NextResponse.json({ error: "Kamu perlu masuk dulu." }, { status: 401 });
  const { input } = await req.json().catch(() => ({ input: "" }));
  const raw = String(input ?? "").trim().slice(0, 5000);
  if (!raw) return NextResponse.json({ error: "Tempel link atau kode embed." }, { status: 400 });

  // Pasted <iframe> embed code: play exactly that player.
  const iframeSrc = extractIframeSrc(raw);
  if (iframeSrc) {
    const u = toUrl(iframeSrc);
    if (!u || u.protocol !== "https:" || isPrivateHost(u.hostname)) {
      return NextResponse.json({ error: "Kode embed harus memakai alamat https." }, { status: 400 });
    }
    const known = parseKnown(u);
    if (known) return NextResponse.json(await withOembed(known));
    const w = raw.match(/\swidth\s*=\s*["']?(\d+)/i)?.[1];
    const h = raw.match(/\sheight\s*=\s*["']?(\d+)/i)?.[1];
    const resolved: Resolved = {
      kind: "iframe",
      provider: u.hostname.replace(/^www\./, ""),
      src: u.toString(),
      aspect: aspectFrom(w, h),
      pageUrl: u.toString(),
      title: raw.match(/\stitle\s*=\s*["']([^"']+)["']/i)?.[1] ?? "",
      thumbnail: null,
      author: null,
    };
    return NextResponse.json(resolved);
  }

  const u = toUrl(raw);
  if (!u || isPrivateHost(u.hostname)) return NextResponse.json({ error: "Link tidak valid." }, { status: 400 });

  const known = parseKnown(u);
  if (known) return NextResponse.json(await withOembed(known));

  const page = await fromPage(u.toString());
  if (page) return NextResponse.json(page);

  return NextResponse.json(
    {
      error:
        "Situs ini tidak menyediakan pemutar embed untuk link tersebut. Coba cari tombol \"Embed\" / \"Sematkan\" di situsnya lalu tempel kodenya di sini.",
    },
    { status: 422 },
  );
}
