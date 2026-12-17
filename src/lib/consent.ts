export type Consent = "all" | "necessary";

const KEY = "vidara:consent";
export const CONSENT_EVENT = "vidara:consent-open";

export function getConsent(): Consent | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "all" || v === "necessary" ? v : null;
  } catch {
    return null;
  }
}

export const CONSENT_CHANGED = "vidara:consent-changed";

export function saveConsent(c: Consent) {
  try {
    localStorage.setItem(KEY, c);
  } catch {}
  window.dispatchEvent(new Event(CONSENT_CHANGED));
}

export function openConsent() {
  window.dispatchEvent(new Event(CONSENT_EVENT));
}
