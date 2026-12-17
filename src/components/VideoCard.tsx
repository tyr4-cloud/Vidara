import Link from "next/link";
import { IconEye } from "@tabler/icons-react";
import { formatViews, gradientFor, timeAgo } from "@/lib/format";
import type { Video } from "@/lib/types";
import Thumb from "./Thumb";

export default function VideoCard({ video, layout = "grid" }: { video: Video; layout?: "grid" | "list" }) {
  if (layout === "list") {
    return (
      <Link href={`/watch/${video.id}`} className="group flex gap-4 rounded-2xl p-2 transition hover:bg-fg/5">
        <Thumb video={video} badge={video.category} className="w-44 shrink-0 sm:w-64" />
        <div className="min-w-0 py-1">
          <div className="line-clamp-2 font-semibold leading-snug">{video.title}</div>
          <div className="muted mt-1 text-xs">
            {formatViews(video.views)} x ditonton · {timeAgo(video.created_at)}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span className="h-5 w-5 rounded-full" style={{ background: gradientFor(video.channel_name) }} />
            <span className="muted">{video.channel_name}</span>
          </div>
          <p className="muted mt-2 line-clamp-2 hidden text-xs sm:block">{video.description}</p>
        </div>
      </Link>
    );
  }

  return (
    <Link href={`/watch/${video.id}`} className="group block">
      <Thumb video={video} badge={video.category} />
      <div className="px-0.5 pt-2.5">
        <div className="line-clamp-1 text-sm font-semibold">{video.title}</div>
        <div className="mt-1 flex items-center justify-between gap-2 text-xs">
          <span className="muted truncate uppercase tracking-wide">{video.channel_name}</span>
          <span className="flex shrink-0 items-center gap-1 font-semibold">
            {formatViews(video.views)}
            <IconEye size={15} className="muted" />
          </span>
        </div>
      </div>
    </Link>
  );
}
