import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

/** Keep in step with the script in index.html. */
export type Mode = "auto" | "light" | "dark";
interface Look { mode: Mode; /** Sidebar shows icons only. */ compact: boolean }

const KEY = "aegis:look";
const media = window.matchMedia("(prefers-color-scheme: dark)");
const listeners = new Set<() => void>();

const load = (): Look => {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return { mode: l.mode === "light" || l.mode === "dark" ? l.mode : "auto", compact: l.compact === true };
  } catch {
    return { mode: "auto", compact: false };
  }
};
let look = load();
const isDark = () => (look.mode === "auto" ? media.matches : look.mode === "dark");
const apply = () => {
  document.documentElement.dataset.theme = isDark() ? "dark" : "light";
  listeners.forEach((l) => l());
};
media.addEventListener("change", apply);
window.addEventListener("storage", (e) => {
  if (e.key !== KEY) return;
  look = load();
  apply();
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useLook = () => useSyncExternalStore(subscribe, () => look);
export const useIsDark = () => useSyncExternalStore(subscribe, isDark);

/** Changes the look. When light and dark swap, the new one opens as a circle from the middle of `from`. */
export const setLook = (patch: Partial<Look>, from?: Element) => {
  const wasDark = isDark();
  look = { ...look, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(look));
  } catch {
    /* not saved, still applied */
  }
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!from || calm || wasDark === isDark() || !("startViewTransition" in document)) return apply();
  const b = from.getBoundingClientRect();
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
  const root = document.documentElement;
  root.style.setProperty("--x", `${x}px`);
  root.style.setProperty("--y", `${y}px`);
  root.style.setProperty("--r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
  document.startViewTransition(() => flushSync(apply));
};
export const toggleTheme = (from?: Element) => setLook({ mode: isDark() ? "light" : "dark" }, from);
