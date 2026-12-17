export function formatTime(sec: number) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const ss = s.toString().padStart(2, "0");
  return h > 0 ? `${h}:${m.toString().padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

export function formatViews(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  if (n >= 1_000) return `${Math.round(n / 1_000)} rb`;
  return `${n}`;
}

export function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  const units: [number, string][] = [
    [31536000, "thn"],
    [2592000, "bln"],
    [604800, "mgg"],
    [86400, "hari"],
    [3600, "jam"],
    [60, "mnt"],
  ];
  for (const [s, label] of units) {
    if (diff >= s) return `${Math.floor(diff / s)} ${label} lalu`;
  }
  return "baru saja";
}

const GRADIENTS = [
  "linear-gradient(135deg,#7F1D1D,#E11D2E)",
  "linear-gradient(135deg,#18181B,#52525B)",
  "linear-gradient(135deg,#1E293B,#0EA5E9)",
  "linear-gradient(135deg,#431407,#F97316)",
  "linear-gradient(135deg,#3F3F46,#E11D2E)",
  "linear-gradient(135deg,#0F172A,#DB2777)",
];

export function gradientFor(key: string) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return GRADIENTS[h % GRADIENTS.length];
}
