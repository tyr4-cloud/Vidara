// Turns a pasted link or embed code into something Vidara can play. Shared by the server
// resolver and the browser; no network access here.

export type EmbedKind = "iframe" | "file";
export type Aspect = "16/9" | "9/16" | "1/1" | "4/5";

export type Parsed = {
  kind: EmbedKind;
  provider: string;
  src: string; // iframe src or media file URL
  aspect: Aspect;
  oembed?: string; // provider oEmbed endpoint for title/thumbnail
  pageUrl: string;
};

export type Resolved = Parsed & {
  title: string;
  thumbnail: string | null;
  author: string | null;
};

const FILE_RE = /\.(mp4|webm|m4v|mov|ogv|m3u8)(\?|#|$)/i;

export function extractIframeSrc(input: string): string | null {
  const m = input.match(/<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i);
  return m ? m[1].replace(/&amp;/g, "&") : null;
}

export function toUrl(raw: string): URL | null {
  try {
    const u = new URL(raw.trim().startsWith("//") ? `https:${raw.trim()}` : raw.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u : null;
  } catch {
    return null;
  }
}

const host = (u: URL) => u.hostname.replace(/^(www\.|m\.|mobile\.)/, "");

// Known platforms. Returns null for anything else (then the server reads the page's own embed tags).
export function parseKnown(u: URL): Parsed | null {
  const h = host(u);
  const page = u.toString();
  const p = u.pathname;

  if (h === "youtube.com" || h === "youtu.be" || h === "youtube-nocookie.com" || h === "music.youtube.com") {
    const id =
      h === "youtu.be"
        ? p.slice(1).split("/")[0]
        : u.searchParams.get("v") || p.match(/\/(?:embed|shorts|live|v)\/([\w-]{6,})/)?.[1];
    if (!id) return null;
    const start = u.searchParams.get("t") || u.searchParams.get("start");
    const s = start ? `?start=${parseInt(start, 10) || 0}` : "";
    return {
      kind: "iframe",
      provider: "YouTube",
      src: `https://www.youtube-nocookie.com/embed/${id}${s}`,
      aspect: p.startsWith("/shorts/") ? "9/16" : "16/9",
      oembed: `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`,
      pageUrl: page,
    };
  }
  if (h === "vimeo.com" || h === "player.vimeo.com") {
    const id = p.match(/(\d{5,})/)?.[1];
    if (!id) return null;
    return {
      kind: "iframe",
      provider: "Vimeo",
      src: `https://player.vimeo.com/video/${id}`,
      aspect: "16/9",
      oembed: `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${id}`)}`,
      pageUrl: page,
    };
  }
  if (h === "dailymotion.com" || h === "dai.ly" || h === "geo.dailymotion.com") {
    const id = h === "dai.ly" ? p.slice(1) : p.match(/\/video\/([a-z0-9]+)/i)?.[1] || u.searchParams.get("video");
    if (!id) return null;
    return {
      kind: "iframe",
      provider: "Dailymotion",
      src: `https://geo.dailymotion.com/player.html?video=${id}`,
      aspect: "16/9",
      oembed: `https://www.dailymotion.com/services/oembed?url=${encodeURIComponent(`https://www.dailymotion.com/video/${id}`)}`,
      pageUrl: page,
    };
  }
  if (h === "tiktok.com" || h.endsWith(".tiktok.com")) {
    const id = p.match(/\/video\/(\d+)/)?.[1] || p.match(/\/player\/v1\/(\d+)/)?.[1];
    if (!id) return null;
    return {
      kind: "iframe",
      provider: "TikTok",
      src: `https://www.tiktok.com/player/v1/${id}`,
      aspect: "9/16",
      oembed: `https://www.tiktok.com/oembed?url=${encodeURIComponent(page)}`,
      pageUrl: page,
    };
  }
  if (h === "instagram.com") {
    const m = p.match(/\/(p|reel|reels|tv)\/([\w-]+)/);
    if (!m) return null;
    const kind = m[1] === "reels" ? "reel" : m[1];
    return { kind: "iframe", provider: "Instagram", src: `https://www.instagram.com/${kind}/${m[2]}/embed`, aspect: "4/5", pageUrl: page };
  }
  if (h === "facebook.com" || h === "fb.watch") {
    return {
      kind: "iframe",
      provider: "Facebook",
      src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(page)}&show_text=false`,
      aspect: p.includes("/reel") ? "9/16" : "16/9",
      pageUrl: page,
    };
  }
  if (h === "twitch.tv" || h === "clips.twitch.tv") {
    // Twitch needs ?parent=<our host>; it's appended in the browser.
    const clip = h === "clips.twitch.tv" ? p.slice(1) : p.match(/\/clip\/([\w-]+)/)?.[1];
    if (clip) return { kind: "iframe", provider: "Twitch", src: `https://clips.twitch.tv/embed?clip=${clip}`, aspect: "16/9", pageUrl: page };
    const vid = p.match(/\/videos\/(\d+)/)?.[1];
    if (vid) return { kind: "iframe", provider: "Twitch", src: `https://player.twitch.tv/?video=${vid}&autoplay=false`, aspect: "16/9", pageUrl: page };
    const channel = p.split("/")[1];
    if (channel) return { kind: "iframe", provider: "Twitch", src: `https://player.twitch.tv/?channel=${channel}&autoplay=false`, aspect: "16/9", pageUrl: page };
    return null;
  }
  if (h === "streamable.com") {
    const id = p.replace(/^\/(e\/)?/, "").split("/")[0];
    if (!id) return null;
    return {
      kind: "iframe",
      provider: "Streamable",
      src: `https://streamable.com/e/${id}`,
      aspect: "16/9",
      oembed: `https://api.streamable.com/oembed.json?url=${encodeURIComponent(`https://streamable.com/${id}`)}`,
      pageUrl: page,
    };
  }
  if (FILE_RE.test(p)) {
    return { kind: "file", provider: u.hostname, src: page, aspect: "16/9", pageUrl: page };
  }
  return null;
}

// Adds what some players need at render time (Twitch requires the embedding site's hostname).
export function playableSrc(src: string): string {
  if (typeof window === "undefined") return src;
  if (/^https:\/\/(player|clips)\.twitch\.tv\//.test(src)) {
    return `${src}${src.includes("?") ? "&" : "?"}parent=${window.location.hostname}`;
  }
  return src;
}
