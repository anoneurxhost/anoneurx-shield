import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

/** Each accent: fill, text on the fill, and the shade used for text on light and on dark panels. */
export const ACCENTS = {
  Blue: ["#3b8cff", "#04122b", "#0b57c4", "#7db4ff"],
  Green: ["#2fc47a", "#03200f", "#0b6b3c", "#58dd9c"],
  Yellow: ["#f7c62f", "#2a1f00", "#7a5800", "#f9d25c"],
  Orange: ["#ff9130", "#2b1300", "#9a4700", "#ffab63"],
  Red: ["#f8505a", "#250306", "#b81a2b", "#ff8b92"],
  Pink: ["#e05fe6", "#26042a", "#9a1fa3", "#ec8ff0"],
  Violet: ["#9a78ff", "#12063a", "#5f35d6", "#b9a2ff"],
  Cyan: ["#27d3e6", "#00252a", "#04677a", "#5fe1ef"],
  Coral: ["#ff7a68", "#2b0a05", "#b5331f", "#ff9b8d"],
} as const;
export type Accent = keyof typeof ACCENTS;
export const FONTS = {
  Inter: '"Inter Variable", system-ui, sans-serif',
  "System font": "system-ui, -apple-system, sans-serif",
  "JetBrains Mono": '"JetBrains Mono Variable", ui-monospace, monospace',
} as const;
export const DENSITIES = ["Relaxed", "Standard", "Tight"] as const;
export const RADII = [4, 8, 12, 16] as const;

export interface Theme {
  mode: "auto" | "light" | "dark";
  accent: Accent;
  density: (typeof DENSITIES)[number];
  font: keyof typeof FONTS;
  radius: (typeof RADII)[number];
  motion: boolean;
  focus: boolean;
  grid: boolean;
  compact: boolean;
}
export const DEFAULT_THEME: Theme = { mode: "auto", accent: "Coral", density: "Standard", font: "Inter", radius: 12, motion: true, focus: false, grid: false, compact: false };

/** The script in index.html applies `attrs` and `vars` from here before the first paint. */
const KEY = "aegis:theme";
const media = window.matchMedia("(prefers-color-scheme: dark)");
const listeners = new Set<() => void>();
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");

const load = (): Theme => {
  try {
    const t = { ...DEFAULT_THEME, ...JSON.parse(localStorage.getItem(KEY) ?? "{}").theme } as Theme;
    return t.accent in ACCENTS && t.font in FONTS && RADII.includes(t.radius) && DENSITIES.includes(t.density) ? t : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
};
let current = load();
export const isDark = () => (current.mode === "auto" ? media.matches : current.mode === "dark");

const looks = () => {
  const [fill, on, light, dark] = ACCENTS[current.accent];
  return {
    attrs: { density: current.density, motion: current.motion ? "on" : "off", focus: current.focus ? "bold" : "normal", grid: current.grid ? "on" : "off" },
    vars: {
      "--accent": rgb(fill), "--on-accent": rgb(on), "--accent-light": rgb(light), "--accent-dark": rgb(dark),
      "--radius": `${current.radius}px`, "--font": FONTS[current.font],
    },
  };
};
const apply = () => {
  const root = document.documentElement;
  const { attrs, vars } = looks();
  root.dataset.theme = isDark() ? "dark" : "light";
  Object.assign(root.dataset, attrs);
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  listeners.forEach((l) => l());
};
apply();
media.addEventListener("change", apply);
window.addEventListener("storage", (e) => {
  if (e.key !== KEY) return;
  current = load();
  apply();
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useTheme = () => useSyncExternalStore(subscribe, () => current);
export const useIsDark = () => useSyncExternalStore(subscribe, isDark);

/** Changes the look. When light and dark swap, the new one opens as a circle from `from`. */
export const setTheme = (patch: Partial<Theme>, from?: { x: number; y: number }, quiet = false) => {
  const wasDark = isDark();
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify({ theme: current, ...looks() }));
  } catch {
    /* not saved, still applied */
  }
  if (!quiet) window.dispatchEvent(new CustomEvent("aegis:toast", { detail: "Theme updated" }));
  const calm = !current.motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!from || calm || wasDark === isDark() || !("startViewTransition" in document)) return apply();
  const root = document.documentElement;
  root.style.setProperty("--x", `${from.x}px`);
  root.style.setProperty("--y", `${from.y}px`);
  root.style.setProperty("--r", `${Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y))}px`);
  document.startViewTransition(() => flushSync(apply));
};
export const centre = (el: Element) => {
  const b = el.getBoundingClientRect();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
