import type { Video } from "./types";

const KEY = "vidara:history";

export function getHistory(): Video[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function addToHistory(v: Video) {
  try {
    const list = [v, ...getHistory().filter((x) => x.id !== v.id)].slice(0, 50);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}

export function clearHistory() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
