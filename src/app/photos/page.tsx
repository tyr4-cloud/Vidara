"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconPhoto, IconUpload } from "@tabler/icons-react";
import PhotoCard from "@/components/PhotoCard";
import { listPhotoPosts, type PhotoPost } from "@/lib/photos";

export default function PhotosPage() {
  const [posts, setPosts] = useState<PhotoPost[] | null>(null);

  useEffect(() => {
    listPhotoPosts().then(setPosts).catch(() => setPosts([]));
  }, []);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="flex items-center gap-2.5 text-xl font-bold tracking-[-0.04em]">
          <IconPhoto size={20} className="text-accent" />
          Foto
        </h1>
        <Link href="/upload/photo" className="btn-pri">
          <IconUpload size={16} />
          Upload foto
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
        {posts === null
          ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-video animate-pulse rounded-xl bg-surface-2" />)
          : posts.map((p) => <PhotoCard key={p.id} post={p} />)}
      </div>
      {posts?.length === 0 && <p className="muted py-10 text-center text-sm">Belum ada album foto.</p>}
    </>
  );
}
