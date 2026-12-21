import { forwardRef, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, ChevronDown, Copy, FlaskConical, Minus, Search as SearchIcon, X, type LucideIcon } from "lucide-react";
import type { Verdict } from "@/lib/checks";
import { useStore } from "@/lib/store";
import { useTitle } from "@/lib/useTitle";
import { buttonClass, cx, EARLY_ACCESS, type ButtonKind } from "@/lib/ui";

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { kind?: ButtonKind }>(
  ({ kind, className, type = "button", ...rest }, ref) => <button ref={ref} type={type} className={buttonClass(kind, className)} {...rest} />,
);
Button.displayName = "Button";

export const Card = ({ children, className }: { children: ReactNode; className?: string }) => <section className={cx("panel", className)}>{children}</section>;

export const PageHead = ({ title, text, children }: { title: string; text?: ReactNode; children?: ReactNode }) => {
  useTitle(title);
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="break-words text-[22px] font-semibold leading-tight tracking-tight">{title}</h1>
        {text && <p className="mt-1 max-w-2xl text-soft">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
};

/** Swaps to a tick for a moment after copying. */
export const CopyButton = ({ value, label }: { value: string; label: string }) => {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState("done");
    } catch {
      setState("failed");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 1800);
  };
  const Icon = state === "done" ? Check : state === "failed" ? X : Copy;
  return (
    <button type="button" onClick={copy} aria-label={`Copy ${label}`} title={`Copy ${label}`} className="grid h-9 w-9 shrink-0 place-items-center text-soft transition-colors hover:bg-text/[0.06] hover:text-text">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={state} initial={{ scale: 0.4, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ duration: 0.14 }} className={state === "done" ? "text-good" : state === "failed" ? "text-bad" : ""}>
          <Icon className="h-4 w-4" />
        </motion.span>
      </AnimatePresence>
      <span role="status" className="sr-only">{state === "done" ? `${label} copied` : state === "failed" ? "Couldn't copy. Select the text instead." : ""}</span>
    </button>
  );
};

/** A DNS record, one row per box in the provider's form. */
export const RecordTable = ({ rows }: { rows: [label: string, value: string][] }) => (
  <dl className="divide-y rounded border bg-bg">
    {rows.map(([label, value]) => (
      <div key={label} className="flex items-center gap-3 py-1 pl-4 pr-1.5">
        <dt className="w-14 shrink-0 text-sm text-soft">{label}</dt>
        <dd className="min-w-0 flex-1 break-all py-1.5 font-mono text-[13px] leading-snug">{value}</dd>
        <CopyButton value={value} label={label.toLowerCase()} />
      </div>
    ))}
  </dl>
);

export const Switch = ({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx("flex h-6 w-[42px] shrink-0 items-center !rounded-full p-[3px] transition-[background-color,box-shadow] duration-300", on ? "justify-end bg-accent" : "bg-faint/50")}>
    <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 34 }} className="h-[18px] w-[18px] rounded-full bg-white shadow" />
  </button>
);

/** A few choices side by side; the marker slides to the chosen one. */
export const Segments = <T extends string>({ label, options, value, onChange }: { label: string; options: readonly (T | { value: T; label: ReactNode })[]; value: T; onChange: (v: T, el: Element) => void }) => (
  <div role="radiogroup" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-[9px] border bg-text/[0.04] p-[3px]">
    {options.map((o) => {
      const v = typeof o === "string" ? o : o.value;
      return (
        <button key={v} type="button" role="radio" aria-checked={v === value} onClick={(e) => onChange(v, e.currentTarget)} className={cx("relative h-[30px] shrink-0 !rounded-[6px] px-3 text-sm font-medium transition-colors", v === value ? "text-text" : "text-soft hover:text-text")}>
          {v === value && <motion.span layoutId={label} transition={{ type: "spring", stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-[6px] border bg-raised shadow-sm" />}
          <span className="relative flex items-center gap-1.5">{typeof o === "string" ? o : o.label}</span>
        </button>
      );
    })}
  </div>
);

export const Search = ({ label, value, onChange, className }: { label: string; value: string; onChange: (v: string) => void; className?: string }) => (
  <span className={cx("relative inline-flex", className)}>
    <SearchIcon aria-hidden="true" className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-faint" />
    <input type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} className="field h-9 w-full pl-9 pr-3 text-sm" />
  </span>
);

export const Select = ({ label, value, onChange, children, className }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode; className?: string }) => (
  <span className={cx("relative inline-flex", className)}>
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="field h-9 w-full cursor-pointer appearance-none pl-3 pr-9 text-sm font-medium [&>option]:bg-raised">
      {children}
    </select>
    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-soft" />
  </span>
);

export const Tag = ({ tone, icon: Icon, children }: { tone: string; icon?: LucideIcon; children: ReactNode }) => (
  <span className={cx("inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] px-2 text-xs font-medium", tone)}>
    {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
    {children}
  </span>
);
const VERDICT: Record<Verdict, [LucideIcon, string, string]> = {
  pass: [Check, "text-good bg-good/10", "OK"],
  warn: [AlertTriangle, "text-warn bg-warn/10", "Improve"],
  fail: [X, "text-bad bg-bad/10", "Fix"],
  skip: [Minus, "text-soft bg-text/[0.06]", "Not needed"],
};
export const VerdictTag = ({ verdict }: { verdict: Verdict }) => {
  const [Icon, tone, label] = VERDICT[verdict];
  return <Tag tone={tone} icon={Icon}>{label}</Tag>;
};

/** Shown on every screen whose numbers are made up. */
export const SampleNote = ({ needs }: { needs: string }) => !useStore().sample ? null : (
  <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-soft">
    <Tag tone="bg-info/10 text-info" icon={FlaskConical}>Sample data</Tag>
    <span>Real data appears once {needs}. That is part of <a href={EARLY_ACCESS} className="text-text underline underline-offset-2">early access</a>.</span>
  </p>
);

export const Empty = ({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children?: ReactNode }) => (
  <Card className="flex flex-col items-center px-6 py-16 text-center">
    <Icon className="h-7 w-7 text-faint" aria-hidden="true" />
    <h2 className="mt-4 text-lg font-semibold">{title}</h2>
    <p className="mt-1.5 max-w-md text-soft">{text}</p>
    {children && <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>}
  </Card>
);
