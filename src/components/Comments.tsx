"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { IconTrash } from "@tabler/icons-react";
import { gradientFor, timeAgo } from "@/lib/format";
import { addComment, deleteComment, listComments, type Comment } from "@/lib/social";
import { supabase } from "@/lib/supabase";

export default function Comments({ videoId, user, admin }: { videoId: string; user: User | null; admin: boolean }) {
  const [list, setList] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listComments(videoId).then(setList).catch(() => setList([]));
  }, [videoId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const text = body.trim();
    if (!text) return setError("Tulis komentar dulu.");
    setBusy(true);
    setError(null);
    try {
      const c = await addComment(videoId, user, text);
      setList((l) => [c, ...l]);
      setBody("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Komentar gagal dikirim.");
    }
    setBusy(false);
  }

  async function remove(id: string) {
    try {
      await deleteComment(id);
      setList((l) => l.filter((c) => c.id !== id));
    } catch {
      setError("Komentar gagal dihapus.");
    }
  }

  if (!supabase) return null;

  return (
    <section className="mt-4">
      <h2 className="mb-3 text-base font-semibold tracking-[-0.035em]">{list.length} komentar</h2>

      {user ? (
        <form onSubmit={submit} className="mb-4 flex flex-col gap-2">
          <textarea
            className="field min-h-[70px]"
            maxLength={1000}
            placeholder="Tulis komentar"
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setError(null);
            }}
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex justify-end gap-2">
            {body && (
              <button type="button" className="btn" onClick={() => setBody("")}>
                Batal
              </button>
            )}
            <button className="btn-pri" disabled={busy}>
              {busy ? "Mengirim…" : "Kirim"}
            </button>
          </div>
        </form>
      ) : (
        <p className="muted mb-4 text-sm">
          <Link href="/login" className="text-accent underline">Masuk</Link> untuk berkomentar.
        </p>
      )}

      <div className="flex flex-col gap-4">
        {list.map((c) => (
          <div key={c.id} className="group flex gap-3">
            <Link
              href={`/channel/${c.user_id}`}
              className="h-8 w-8 shrink-0 rounded-full border-[1.5px] border-fg/30"
              style={{ background: gradientFor(c.user_name) }}
              aria-label={c.user_name}
            />
            <div className="min-w-0 flex-1">
              <div className="muted text-xs">
                <Link href={`/channel/${c.user_id}`} className="font-semibold text-fg">@{c.user_name}</Link> · {timeAgo(c.created_at)}
              </div>
              <p className="whitespace-pre-line break-words text-sm">{c.body}</p>
            </div>
            {(user?.id === c.user_id || admin) && (
              <button
                onClick={() => remove(c.id)}
                aria-label="Hapus komentar"
                className="muted self-start transition hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <IconTrash size={16} />
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
