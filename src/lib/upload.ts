import { Upload } from "tus-js-client";
import { supabase } from "./supabase";

export const BUNNY_ENABLED = !!process.env.NEXT_PUBLIC_BUNNY_LIBRARY_ID;
export const MAX_DURATION_MIN = 60;
export const MAX_BUNNY_UPLOAD_GB = 8;

// POST to our own API routes with the signed-in user's access token.
export async function api<T = Record<string, unknown>>(path: string, body: unknown): Promise<T> {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Permintaan gagal (${res.status})`);
  return json as T;
}

export type UploadTicket = { id: string; guid: string; libraryId: string; expires: number; signature: string };

// Chunked upload straight to Bunny. Network drops are retried and resumed from the last chunk
// within this page session; a fresh attempt creates a new Bunny video, so nothing is stored for later.
export function uploadToBunny(
  file: File,
  t: UploadTicket,
  onProgress: (pct: number) => void,
): { promise: Promise<void>; abort: () => void } {
  let upload: Upload;
  const promise = new Promise<void>((resolve, reject) => {
    upload = new Upload(file, {
      endpoint: "https://video.bunnycdn.com/tusupload",
      retryDelays: [0, 3000, 5000, 10000, 20000, 60000],
      chunkSize: 50 * 1024 * 1024,
      headers: {
        AuthorizationSignature: t.signature,
        AuthorizationExpire: String(t.expires),
        VideoId: t.guid,
        LibraryId: t.libraryId,
      },
      metadata: { filetype: file.type, title: file.name },
      storeFingerprintForResuming: false,
      onProgress: (sent, total) => onProgress(Math.round((sent / total) * 100)),
      onSuccess: () => resolve(),
      onError: (err) => reject(err),
    });
    upload.start();
  });
  return { promise, abort: () => upload?.abort() };
}

export type SyncResult = { status: "processing" | "ready" | "failed"; progress?: number; error?: string };

export const syncVideo = (id: string) => api<SyncResult>("/api/upload/sync", { id });
