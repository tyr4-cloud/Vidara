"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import VideoCard from "@/components/VideoCard";
import { listVideos } from "@/lib/data";
import { formatViews, gradientFor } from "@/lib/format";
import { currentUser, displayName, getSubs, setSub } from "@/lib/social";
import type { Video } from "@/lib/types";

export default function ChannelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = use(params);
  const router = useRouter();
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [videos, setVideos] = useState<Video[] | null>(null);
  const [subs, setSubs] = useState({ count: 0, subscribed: false });

  useEffect(() => {
    currentUser().then(setUser);
  }, []);

  // "/channel/me" points at the signed-in user's own channel.
  const id = rawId === "me" ? user?.id : rawId;

  useEffect(() => {
    if (user === undefined) return;
    if (!id) {
      router.replace("/login");
      return;
    }
    listVideos({ owners: [id] }).then(setVideos).catch(() => setVideos([]));
    getSubs(id, user?.id).then(setSubs);
  }, [id, user, router]);

  const isMe = !!user && user.id === id;
  const name = videos?.[0]?.channel_name ?? (isMe && user ? displayName(user) : "Channel");
  const totalViews = (videos ?? []).reduce((n, v) => n + v.views, 0);

  async function toggleSub() {
    if (!user) return router.push("/login");
    if (!id) return;
    const next = !subs.subscribed;
    setSubs((s) => ({ subscribed: next, count: s.count + (next ? 1 : -1) }));
    try {
      await setSub(id, user.id, next);
    } catch {
      setSubs((s) => ({ subscribed: !next, count: s.count + (next ? -1 : 1) }));
    }
  }

  return (
    <>
      <div className="glass overflow-hidden rounded-2xl">
        <div className="h-28 sm:h-36" style={{ background: gradientFor(name) }} />
        <div className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
          <div className="-mt-12 h-20 w-20 rounded-full border-4 border-surface" style={{ background: gradientFor(name + "a") }} />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold tracking-[-0.04em]">{name}</h1>
            <p className="muted text-sm">
              {formatViews(subs.count)} pelanggan · {videos?.length ?? 0} video · {formatViews(totalViews)} x ditonton
            </p>
          </div>
          {isMe ? (
            <Link href="/upload" className="btn-pri">Upload video</Link>
          ) : (
            <button className={subs.subscribed ? "btn" : "btn-pri"} onClick={toggleSub}>
              {subs.subscribed ? "Berlangganan" : "Langganan"}
            </button>
          )}
        </div>
      </div>

      <h2 className="text-base font-semibold tracking-[-0.035em]">Video</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4">
        {videos === null
          ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="glass h-[230px] animate-pulse rounded-[18px]" />)
          : videos.map((v) => <VideoCard key={v.id} video={v} />)}
      </div>
      {videos?.length === 0 && (
        <p className="muted py-10 text-center text-sm">{isMe ? "Kamu belum upload video." : "Channel ini belum punya video."}</p>
      )}
    </>
  );
}
