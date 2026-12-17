"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconUsers } from "@tabler/icons-react";
import type { User } from "@supabase/supabase-js";
import VideoCard from "@/components/VideoCard";
import { listVideos } from "@/lib/data";
import { currentUser, subscribedChannelIds } from "@/lib/social";
import type { Video } from "@/lib/types";

export default function SubscriptionsPage() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [videos, setVideos] = useState<Video[] | null>(null);

  useEffect(() => {
    currentUser().then(async (u) => {
      setUser(u);
      if (!u) return;
      const ids = await subscribedChannelIds(u.id);
      setVideos(await listVideos({ owners: ids }));
    });
  }, []);

  return (
    <>
      <h1 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.035em]">
        <IconUsers size={20} />
        Langganan
      </h1>
      {user === null ? (
        <p className="muted py-10 text-center text-sm">
          <Link href="/login" className="text-accent underline">Masuk</Link> untuk melihat video dari channel langgananmu.
        </p>
      ) : videos?.length === 0 ? (
        <p className="muted py-10 text-center text-sm">Belum ada video. Langganan channel dulu dari halaman tonton.</p>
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
