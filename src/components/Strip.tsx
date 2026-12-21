import type { Verdict } from "@/lib/checks";
import type { Tick } from "@/lib/ticks";
import { cx } from "@/lib/ui";

const FILL: Record<Verdict, string> = { pass: "bg-[rgb(var(--tick-good))]", warn: "bg-[rgb(var(--tick-warn))]", fail: "bg-[rgb(var(--tick-bad))]", skip: "bg-[rgb(var(--tick-off))]" };
/** Problems are also shorter, so the strip can be read without telling the colours apart. */
const HEIGHT: Record<Verdict, string> = { pass: "h-full", warn: "h-2/3", fail: "h-1/3", skip: "h-full opacity-60" };

/** One mark per check: the whole state of something at a glance. */
export const Strip = ({ ticks, className }: { ticks: Tick[]; className?: string }) => {
  const count = (s: Verdict) => ticks.filter((t) => t.state === s).length;
  return (
    <div role="img" aria-label={`${count("pass")} OK, ${count("warn")} to improve, ${count("fail")} to fix`} className={cx("flex h-6 items-end gap-[3px]", className)}>
      {ticks.map((t, i) => (
        <span key={i} title={t.label} className="flex h-full max-w-[10px] flex-1 items-end">
          <span style={{ animationDelay: `${i * 25}ms` }} className={cx("grow w-full rounded-[2px]", FILL[t.state], HEIGHT[t.state])} />
        </span>
      ))}
    </div>
  );
};
