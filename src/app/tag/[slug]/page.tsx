"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { IconMovie } from "@tabler/icons-react";
import VideoCard from "@/components/VideoCard";
import PhotoCard from "@/components/PhotoCard";
import { photosTagging, type PhotoPost } from "@/lib/photos";
import Avatar from "@/components/Avatar";
import { formatViews, gradientFor } from "@/lib/format";
import { getPerson, videosTagging, type Person } from "@/lib/people";
import type { Video } from "@/lib/types";

export default function TagPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [person, setPerson] = useState<Person | null | undefined>(undefined);
  const [videos, setVideos] = useState<Video[] | null>(null);
  const [photos, setPhotos] = useState<PhotoPost[]>([]);

  useEffect(() => {
    getPerson(slug)
      .then((p) => {
        setPerson(p);
        if (p) {
          videosTagging(p.slug).then(setVideos).catch(() => setVideos([]));
          photosTagging(p.slug).then(setPhotos).catch(() => {});
        }
      })
      .catch(() => setPerson(null));
  }, [slug]);

  if (person === undefined) return <div className="h-56 animate-pulse rounded-2xl bg-surface-2" />;
  if (person === null)
    return (
      <div className="glass rounded-2xl p-10 text-center">
        <p className="mb-4">Aktor tidak ditemukan.</p>
        <Link href="/" className="btn-pri">Kembali ke beranda</Link>
      </div>
    );

  const views = (videos ?? []).reduce((n, v) => n + v.views, 0);

  return (
    <>
      <section className="glass overflow-hidden rounded-2xl">
        <div className="h-28 sm:h-40" style={{ background: gradientFor(person.slug) }} />
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:p-6">
          <div className="-mt-16 w-fit rounded-full border-4 border-surface sm:-mt-20">
            <Avatar name={person.name} url={person.avatar_url} size={112} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-[-0.04em]">{person.name}</h1>
            <p className="muted flex items-center gap-1 text-sm">
              <IconMovie size={15} />
              Aktor · {videos?.length ?? 0} video · {photos.length} album foto · {formatViews(views)} x ditonton
            </p>
          </div>
        </div>
        {person.bio && <p className="whitespace-pre-line break-words px-5 pb-6 text-sm leading-relaxed sm:px-6">{person.bio}</p>}
      </section>

      <h2 className="text-xl font-bold tracking-[-0.04em]">Video dengan {person.name}</h2>
      <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
        {videos === null
          ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="aspect-video animate-pulse rounded-xl bg-surface-2" />)
          : videos.map((v) => <VideoCard key={v.id} video={v} />)}
      </div>
      {videos?.length === 0 && (
        <p className="muted py-10 text-center text-sm">
          Belum ada video. Pilih {person.name} di kolom Aktor saat upload atau edit video.
        </p>
      )}

      {photos.length > 0 && (
        <>
          <h2 className="text-xl font-bold tracking-[-0.04em]">Foto dengan {person.name}</h2>
          <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
            {photos.map((p) => (
              <PhotoCard key={p.id} post={p} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
