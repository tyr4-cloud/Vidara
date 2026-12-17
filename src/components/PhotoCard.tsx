import Link from "next/link";
import { IconEye, IconPhoto } from "@tabler/icons-react";
import { formatViews, gradientFor } from "@/lib/format";
import type { PhotoPost } from "@/lib/photos";

export default function PhotoCard({ post }: { post: PhotoPost }) {
  return (
    <Link href={`/photo/${post.id}`} className="group block">
      <div className="relative aspect-video overflow-hidden rounded-xl" style={{ background: gradientFor(post.id) }}>
        {post.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.cover_url}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        )}
        <span className="absolute left-2.5 top-2.5 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">
          {post.category}
        </span>
        <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-medium text-white">
          <IconPhoto size={13} />
          {post.photo_count}
        </span>
      </div>
      <div className="px-0.5 pt-2.5">
        <div className="line-clamp-1 text-sm font-semibold">{post.title}</div>
        <div className="mt-1 flex items-center justify-between gap-2 text-xs">
          <span className="muted truncate uppercase tracking-wide">{post.channel_name}</span>
          <span className="flex shrink-0 items-center gap-1 font-semibold">
            {formatViews(post.views)}
            <IconEye size={15} className="muted" />
          </span>
        </div>
      </div>
    </Link>
  );
}
