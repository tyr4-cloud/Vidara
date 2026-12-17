"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  IconMaximize,
  IconMinimize,
  IconPictureInPicture,
  IconPlayerPause,
  IconPlayerPlay,
  IconRewindBackward10,
  IconRewindForward10,
  IconVolume,
  IconVolume2,
  IconVolumeOff,
} from "@tabler/icons-react";
import { formatTime } from "@/lib/format";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

type Props = { id: string; src: string; poster?: string | null; onEnded?: () => void };

export default function VideoPlayer({ id, src, poster, onEnded }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [speedOpen, setSpeedOpen] = useState(false);
  const [full, setFull] = useState(false);
  const [showUi, setShowUi] = useState(true);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const destroy = attachSource(v, src);
    // Resume from last position.
    const saved = Number(safeGet(`pos:${id}`) ?? 0);
    const onMeta = () => {
      if (saved > 5 && saved < v.duration - 5) v.currentTime = saved;
    };
    v.addEventListener("loadedmetadata", onMeta, { once: true });
    return () => {
      v.removeEventListener("loadedmetadata", onMeta);
      destroy();
    };
  }, [id, src]);

  // Hover preview: a second, muted copy of the video seeks to the hovered time.
  const bar = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const previewCleanup = useRef<(() => void) | null>(null);
  const pendingSeek = useRef<number | null>(null);
  const [hover, setHover] = useState<{ x: number; width: number; time: number } | null>(null);
  const [previewReady, setPreviewReady] = useState(false);

  useEffect(() => {
    setPreviewReady(false);
    return () => {
      previewCleanup.current?.();
      previewCleanup.current = null;
    };
  }, [src]);

  function seekPreview(t: number) {
    const p = preview.current;
    if (!p) return;
    if (!previewCleanup.current) {
      p.preload = "auto";
      previewCleanup.current = attachSource(p, src, true);
    }
    if (p.seeking || p.readyState < 1) pendingSeek.current = t;
    else p.currentTime = t;
  }

  function onPreviewSeeked() {
    setPreviewReady(true);
    const t = pendingSeek.current;
    if (t !== null && preview.current) {
      pendingSeek.current = null;
      preview.current.currentTime = t;
    }
  }

  function onBarMove(e: React.PointerEvent) {
    if (!duration || !bar.current) return;
    const rect = bar.current.getBoundingClientRect();
    const x = Math.min(Math.max(0, e.clientX - rect.left), rect.width);
    const t = (x / rect.width) * duration;
    setHover({ x, width: rect.width, time: t });
    seekPreview(t);
  }

  const toggle = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  const seekBy = useCallback((s: number) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = Math.min(Math.max(0, v.currentTime + s), v.duration || 0);
    setFlash(s > 0 ? `+${s} dtk` : `${s} dtk`);
  }, []);

  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen();
    else wrap.current?.requestFullscreen?.();
  }, []);

  const toggleMute = useCallback(() => {
    const v = video.current;
    if (!v) return;
    v.muted = !v.muted;
  }, []);

  useEffect(() => {
    const onFs = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Keyboard shortcuts (ignored while typing in inputs).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      const v = video.current;
      if (!v) return;
      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          toggle();
          break;
        case "arrowright":
        case "l":
          seekBy(10);
          break;
        case "arrowleft":
        case "j":
          seekBy(-10);
          break;
        case "arrowup":
          e.preventDefault();
          v.volume = Math.min(1, v.volume + 0.1);
          break;
        case "arrowdown":
          e.preventDefault();
          v.volume = Math.max(0, v.volume - 0.1);
          break;
        case "m":
          toggleMute();
          break;
        case "f":
          toggleFull();
          break;
      }
      poke();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  },[toggle, seekBy, toggleMute, toggleFull]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 600);
    return () => clearTimeout(t);
  }, [flash]);

  function poke() {
    setShowUi(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (!video.current?.paused) setShowUi(false);
    }, 2500);
  }

  function onTime() {
    const v = video.current!;
    setTime(v.currentTime);
    if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1));
    if (Math.floor(v.currentTime) % 5 === 0) safeSet(`pos:${id}`, String(v.currentTime));
  }

  async function pip() {
    const v = video.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v.requestPictureInPicture();
    } catch {}
  }

  function setRate(s: number) {
    if (video.current) video.current.playbackRate = s;
    setSpeed(s);
    setSpeedOpen(false);
  }

  const pct = duration ? (time / duration) * 100 : 0;
  const bufPct = duration ? (buffered / duration) * 100 : 0;
  const VolIcon = muted || volume === 0 ? IconVolumeOff : volume < 0.5 ? IconVolume2 : IconVolume;
  const uiVisible = showUi || !playing;

  return (
    <div
      ref={wrap}
      onMouseMove={poke}
      onMouseLeave={() => playing && setShowUi(false)}
      className={`group relative aspect-video select-none overflow-hidden rounded-2xl bg-black ${
        full ? "rounded-none" : ""
      } ${uiVisible ? "" : "cursor-none"}`}
    >
      <video
        ref={video}
        poster={poster ?? undefined}
        playsInline
        className="h-full w-full"
        onClick={toggle}
        onDoubleClick={toggleFull}
        onPlay={() => {
          setPlaying(true);
          poke();
        }}
        onPause={() => {
          setPlaying(false);
          setShowUi(true);
        }}
        onTimeUpdate={onTime}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onWaiting={() => setLoading(true)}
        onCanPlay={() => setLoading(false)}
        onPlaying={() => setLoading(false)}
        onVolumeChange={(e) => {
          setVolume(e.currentTarget.volume);
          setMuted(e.currentTarget.muted);
        }}
        onEnded={() => {
          safeSet(`pos:${id}`, "0");
          onEnded?.();
        }}
      />

      {loading && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/20 border-t-accent" />
        </div>
      )}

      {!playing && !loading && (
        <button
          onClick={toggle}
          aria-label="Putar"
          className="absolute inset-0 m-auto grid h-[76px] w-[76px] bg-accent text-white shadow-lg place-items-center rounded-full transition hover:scale-105"
        >
          <IconPlayerPlay size={32} />
        </button>
      )}

      {flash && (
        <div className="pointer-events-none absolute left-1/2 bg-black/70 text-white top-6 -translate-x-1/2 rounded-full px-4 py-1.5 text-sm">
          {flash}
        </div>
      )}

      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent pt-8 text-white rounded-b-2xl px-3 pb-2 transition-opacity duration-300 sm:px-4 ${
          uiVisible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div
          ref={bar}
          onPointerMove={onBarMove}
          onPointerEnter={onBarMove}
          onPointerLeave={() => setHover(null)}
          className="group/bar relative mb-2 h-[5px] rounded-full bg-white/15 transition-[height] hover:h-[7px]"
        >
          <div
            className={`pointer-events-none absolute bottom-5 bg-black/80 text-white z-10 w-[168px] overflow-hidden rounded-xl p-1 transition-opacity duration-150 ${
              hover ? "opacity-100" : "opacity-0"
            }`}
            style={{
              left: hover ? Math.min(Math.max(hover.x - 84, 0), Math.max(hover.width - 168, 0)) : 0,
            }}
            aria-hidden
          >
            <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
              <video
                ref={preview}
                muted
                playsInline
                preload="none"
                onSeeked={onPreviewSeeked}
                onLoadedMetadata={onPreviewSeeked}
                className={`h-full w-full object-cover transition-opacity ${previewReady ? "opacity-100" : "opacity-0"}`}
              />
              {!previewReady && (
                <div className="absolute inset-0 grid place-items-center">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-accent" />
                </div>
              )}
            </div>
            <div className="py-0.5 text-center text-xs font-semibold tabular-nums">{formatTime(hover?.time ?? 0)}</div>
          </div>
          {hover && (
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-white/30"
              style={{ width: `${(hover.x / hover.width) * 100}%` }}
            />
          )}
          <div className="absolute inset-y-0 left-0 rounded-full bg-white/25" style={{ width: `${bufPct}%` }} />
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-accent"
            style={{ width: `${pct}%` }}
          />
          <div
            className="absolute top-1/2 h-[13px] w-[13px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_10px_rgb(var(--accent))]"
            style={{ left: `${pct}%` }}
          />
          <input
            type="range"
            aria-label="Posisi video"
            min={0}
            max={duration || 0}
            step={0.1}
            value={time}
            onChange={(e) => {
              if (video.current) video.current.currentTime = Number(e.target.value);
            }}
            className="absolute -inset-y-2 left-0 w-full cursor-pointer opacity-0"
          />
        </div>

        <div className="flex items-center gap-2.5 text-[13px] sm:gap-3.5">
          <button onClick={toggle} aria-label={playing ? "Jeda" : "Putar"}>
            {playing ? <IconPlayerPause size={20} /> : <IconPlayerPlay size={20} />}
          </button>
          <button onClick={() => seekBy(-10)} aria-label="Mundur 10 detik" className="hidden sm:block">
            <IconRewindBackward10 size={20} />
          </button>
          <button onClick={() => seekBy(10)} aria-label="Maju 10 detik" className="hidden sm:block">
            <IconRewindForward10 size={20} />
          </button>
          <div className="group/vol flex items-center gap-1.5">
            <button onClick={toggleMute} aria-label="Bisukan">
              <VolIcon size={20} />
            </button>
            <input
              type="range"
              aria-label="Volume"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const v = video.current;
                if (!v) return;
                v.volume = Number(e.target.value);
                v.muted = v.volume === 0;
              }}
              className="range hidden w-0 transition-all group-hover/vol:w-20 sm:block"
            />
          </div>
          <span className="tabular-nums">
            {formatTime(time)} / {formatTime(duration)}
          </span>
          <span className="flex-1" />
          <div className="relative">
            <button
              onClick={() => setSpeedOpen((o) => !o)}
              className="rounded-full bg-white/15 px-2 py-0.5 text-xs"
            >
              {speed}x
            </button>
            {speedOpen && (
              <div className="absolute bottom-8 right-0 flex flex-col rounded-xl bg-black/85 p-1 text-white">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setRate(s)}
                    className={`rounded-lg px-3 py-1 text-left text-xs hover:bg-white/15 ${s === speed ? "text-accent" : ""}`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            )}
          </div>
          <button onClick={pip} aria-label="Picture in picture" className="hidden sm:block">
            <IconPictureInPicture size={20} />
          </button>
          <button onClick={toggleFull} aria-label="Layar penuh">
            {full ? <IconMinimize size={20} /> : <IconMaximize size={20} />}
          </button>
        </div>
      </div>
    </div>
  );
}

// Native playback for MP4/WebM (and HLS on Safari); hls.js for .m3u8 elsewhere.
// `light` picks the lowest HLS quality, used by the hover preview.
function attachSource(v: HTMLVideoElement, src: string, light = false): () => void {
  let cancelled = false;
  let destroy = () => {};
  if (src.includes(".m3u8") && !v.canPlayType("application/vnd.apple.mpegurl")) {
    import("hls.js").then(({ default: Hls }) => {
      if (cancelled || !Hls.isSupported()) return;
      const hls = new Hls(light ? { startLevel: 0, autoStartLoad: true, maxBufferLength: 2 } : {});
      if (light) hls.on(Hls.Events.MANIFEST_PARSED, () => (hls.autoLevelCapping = 0));
      hls.loadSource(src);
      hls.attachMedia(v);
      destroy = () => hls.destroy();
    });
  } else {
    v.src = src;
  }
  return () => {
    cancelled = true;
    destroy();
  };
}

function safeGet(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function safeSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {}
}
