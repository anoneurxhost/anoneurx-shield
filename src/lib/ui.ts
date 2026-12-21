export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const KIND = {
  main: "bg-text text-bg hover:bg-text/85",
  plain: "border bg-surface hover:border-faint/60 hover:bg-text/[0.03]",
  quiet: "text-soft hover:bg-text/[0.06] hover:text-text",
  danger: "bg-bad/10 text-bad hover:bg-bad/20",
};
export type ButtonKind = keyof typeof KIND;
export const buttonClass = (kind: ButtonKind = "plain", className = "") =>
  cx("inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap px-3.5 text-sm font-medium transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60", KIND[kind], className);

/** Opens the search box in the shell (components/Palette). */
export const openPalette = () => window.dispatchEvent(new Event("aegis:palette"));

export const EARLY_ACCESS = "https://aegis.anoneurx.com/early-access";

export const toast = (text: string) => window.dispatchEvent(new CustomEvent("aegis:toast", { detail: text }));

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
export const ago = (at: number) => {
  const s = Math.round((at - Date.now()) / 1000);
  if (s > -45) return "just now";
  if (s > -3600) return rtf.format(Math.round(s / 60), "minute");
  if (s > -86400) return rtf.format(Math.round(s / 3600), "hour");
  return rtf.format(Math.round(s / 86400), "day");
};
export const fullDate = (at: number) => new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
export const download = (name: string, text: string, type: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
