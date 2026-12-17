"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MOBILE_QUERY, MOBILE_VARIANT, NO_AD_PATHS, injectHtml, loadSlots, type AdSlotKey } from "@/lib/ads";

// Ads show to every visitor, except on the pages listed in NO_AD_PATHS.
function useAdsAllowed() {
  const path = usePathname();
  return !NO_AD_PATHS.some((p) => path.startsWith(p));
}

// Each banner runs in its own same-origin iframe: ad scripts that use document.write or
// global variables (e.g. Adsterra's atOptions) then behave as on a freshly loaded page.
function frameDoc(code: string) {
  // "safe center" keeps over-wide ads left-aligned so their full width is measurable.
  return `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}body{display:flex;justify-content:safe center}</style></head><body>${code}</body></html>`;
}

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    setMobile(mq.matches);
    const update = () => setMobile(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return mobile;
}

type BannerSlot = "home_banner" | "watch_below" | "watch_sidebar";

export function AdSlot({ slot, className = "" }: { slot: BannerSlot; className?: string }) {
  const allowed = useAdsAllowed();
  const mobile = useIsMobile();
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!allowed || !el) return;
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    loadSlots().then((slots) => {
      const usable = (key?: AdSlotKey) => slots.find((x) => x.key === key && x.enabled && x.code.trim());
      // On phones, a filled "<slot>_mobile" replaces the desktop code.
      const s = (mobile && usable(MOBILE_VARIANT[slot])) || usable(slot);
      if (cancelled || !s) return;
      const frame = document.createElement("iframe");
      frame.title = "Iklan";
      frame.setAttribute("scrolling", "no");
      frame.style.cssText = "width:100%;height:0;border:0;display:block;color-scheme:normal";
      frame.srcdoc = frameDoc(s.code);
      el.innerHTML = "";
      el.appendChild(frame);
      setVisible(true);
      // Follow the ad's real size as it loads (same-origin srcdoc, so the body is readable).
      // Ads wider than the slot (e.g. 728×90 on a phone) are scaled down to fit instead of being cut off.
      timer = setInterval(() => {
        const body = frame.contentDocument?.body;
        if (!body) return;
        const h = body.scrollHeight;
        const w = body.scrollWidth;
        const avail = el.clientWidth;
        if (!h || !avail) return;
        const scale = w > avail ? avail / w : 1;
        frame.style.width = scale < 1 ? `${w}px` : "100%";
        frame.style.height = `${h}px`;
        frame.style.transform = scale < 1 ? `scale(${scale})` : "";
        frame.style.transformOrigin = "top left";
        el.style.height = `${Math.ceil(h * scale)}px`;
      }, 500);
    });
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      el.innerHTML = "";
      el.style.height = "";
      setVisible(false);
    };
  }, [allowed, slot, mobile]);

  return (
    <div className={visible ? `flex flex-col items-center gap-1 ${className}` : "hidden"}>
      <span className="muted self-start text-[10px] uppercase tracking-wider">Iklan</span>
      <div ref={box} className="w-full max-w-full overflow-hidden" />
    </div>
  );
}

// Site-wide scripts (social bar, popunder, push). Injected once per page load.
export function GlobalAds() {
  const allowed = useAdsAllowed();
  useEffect(() => {
    if (!allowed) return;
    const w = window as unknown as { __vidaraGlobalAds?: boolean };
    if (w.__vidaraGlobalAds) return;
    loadSlots().then((slots) => {
      const s = slots.find((x) => x.key === "global");
      if (!s?.enabled || !s.code.trim() || w.__vidaraGlobalAds) return;
      w.__vidaraGlobalAds = true;
      const holder = document.createElement("div");
      holder.id = "vidara-global-ads";
      document.body.appendChild(holder);
      injectHtml(holder, s.code);
    });
  }, [allowed]);
  return null;
}
