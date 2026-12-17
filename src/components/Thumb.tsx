import { formatTime, gradientFor } from "@/lib/format";
import type { Video } from "@/lib/types";

export default function Thumb({ video, className = "", badge }: { video: Video; className?: string; badge?: string }) {
  return (
    <div
      className={`relative aspect-video overflow-hidden rounded-xl ${className}`}
      style={{ background: gradientFor(video.id) }}
    >
      {video.thumbnail_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={video.thumbnail_url}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center p-3 text-center text-sm font-semibold tracking-[-0.03em] text-white/85">
          {video.title}
        </div>
      )}
      {badge && (
        <span className="absolute left-2.5 top-2.5 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">
          {badge}
        </span>
      )}
      {video.duration > 0 && (
        <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-white">
          {formatTime(video.duration)}
        </span>
      )}
    </div>
  );
}
