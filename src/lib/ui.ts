export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const KIND = {
  main: "lit hover:brightness-110",
  plain: "glass border text-text hover:border-edge/35",
  quiet: "text-soft hover:bg-edge/10 hover:text-text",
  danger: "border !border-bad/45 text-bad hover:bg-bad/10",
};
export type ButtonKind = keyof typeof KIND;
export const buttonClass = (kind: ButtonKind = "plain", className = "") =>
  cx("inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap px-4 text-sm font-medium transition-[filter,background-color,border-color,transform] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60", KIND[kind], className);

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
