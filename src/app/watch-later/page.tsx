"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconClock } from "@tabler/icons-react";
import type { User } from "@supabase/supabase-js";
import VideoCard from "@/components/VideoCard";
import { currentUser, listSaved } from "@/lib/social";
import type { Video } from "@/lib/types";

export default function WatchLaterPage() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [videos, setVideos] = useState<Video[] | null>(null);

  useEffect(() => {
    currentUser().then(async (u) => {
      setUser(u);
      if (u) setVideos(await listSaved(u.id).catch(() => []));
    });
  }, []);

  return (
    <>
      <h1 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.035em]">
        <IconClock size={20} />
        Tonton nanti
      </h1>
      {user === null ? (
        <p className="muted py-10 text-center text-sm">
          <Link href="/login" className="text-accent underline">Masuk</Link> untuk menyimpan video.
        </p>
      ) : videos?.length === 0 ? (
        <p className="muted py-10 text-center text-sm">Belum ada video tersimpan. Klik &quot;Simpan&quot; di halaman tonton.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4">
          {(videos ?? []).map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </>
  );
}
