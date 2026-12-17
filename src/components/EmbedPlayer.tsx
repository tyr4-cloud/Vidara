"use client";

import { useEffect, useState } from "react";
import { playableSrc, type Aspect } from "@/lib/embed";

// Plays a video hosted elsewhere through that site's own embed player.
export default function EmbedPlayer({ src, aspect = "16/9", title }: { src: string; aspect?: Aspect | string; title: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => setUrl(playableSrc(src)), [src]);

  const portrait = aspect === "9/16" || aspect === "4/5";
  return (
    <div className="flex justify-center overflow-hidden rounded-2xl bg-black">
      <div
        className={portrait ? "w-full max-w-[min(100%,calc(78vh*9/16))]" : "w-full"}
        style={{ aspectRatio: aspect.replace("/", " / ") }}
      >
        {url && (
          <iframe
            src={url}
            title={title}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox allow-forms"
            loading="lazy"
          />
        )}
      </div>
    </div>
  );
}
