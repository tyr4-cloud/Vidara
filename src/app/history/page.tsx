"use client";

import { useEffect, useState } from "react";
import { IconHistory } from "@tabler/icons-react";
import VideoCard from "@/components/VideoCard";
import { clearHistory, getHistory } from "@/lib/history";
import type { Video } from "@/lib/types";

export default function HistoryPage() {
  const [list, setList] = useState<Video[]>([]);
  useEffect(() => setList(getHistory()), []);

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.035em]">
          <IconHistory size={20} />
          Riwayat tontonan
        </h1>
        {list.length > 0 && (
          <button
            className="btn"
            onClick={() => {
              clearHistory();
              setList([]);
            }}
          >
            Hapus riwayat
          </button>
        )}
      </div>
      {list.length === 0 ? (
        <p className="muted py-10 text-center text-sm">Video yang kamu tonton akan muncul di sini.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4">
          {list.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </>
  );
}
