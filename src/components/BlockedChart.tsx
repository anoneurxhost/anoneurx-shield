import { useState } from "react";
import { motion } from "framer-motion";
import { cx } from "@/lib/ui";

/** Blocked requests per hour. One series, so one colour and no legend. */
export const BlockedChart = ({ values, height = 150 }: { values: number[]; height?: number }) => {
  const [at, setAt] = useState<number | null>(null);
  const now = new Date().getHours();
  const hour = (i: number) => `${String((now - values.length + 1 + i + 48) % 24).padStart(2, "0")}:00`;
  const max = Math.max(...values);
  const top = max > 50 ? Math.ceil(max / 50) * 50 : max > 10 ? Math.ceil(max / 10) * 10 : 10;
  const peak = max ? values.indexOf(max) : -1;
  const label = at ?? peak;
  return (
    <figure>
      <div className="relative" style={{ height }} onPointerLeave={() => setAt(null)}>
        {[1, 0.5, 0].map((f) => (
          <div key={f} aria-hidden="true" className="absolute inset-x-0 border-t" style={{ bottom: `${f * 100}%` }}><span className="absolute left-0 top-0.5 text-xs tabular-nums text-soft">{f > 0 && top * f}</span></div>
        ))}
        <div className="absolute inset-0 left-9 flex" aria-hidden="true">
          {values.map((v, i) => (
            <div key={i} onPointerEnter={() => setAt(i)} className="relative flex h-full flex-1 items-end px-px">
              <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.6, delay: i * 0.015, ease: [0.22, 1, 0.36, 1] }} style={{ height: `${(v / top) * 100}%` }} className={cx("mx-auto w-full max-w-[22px] origin-bottom rounded-t-[4px] bg-accent transition-opacity", at !== null && at !== i && "opacity-45")} />
              {i === label && (
                <span className={cx("pop pointer-events-none absolute z-10 whitespace-nowrap px-2.5 py-1 text-xs tabular-nums", i > values.length / 2 ? "right-full mr-1.5" : "left-full ml-1.5")} style={{ bottom: `${Math.min((v / top) * 100, 78)}%` }}>
                  <strong className="font-semibold">{v}</strong> <span className="text-soft">blocked, {hour(i)}</span>
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="mt-1.5 flex justify-between pl-9 text-xs tabular-nums text-soft"><span>{hour(0)}</span><span>{hour(12)}</span><span>Now</span></div>
      <table className="sr-only"><caption>Blocked requests per hour</caption><thead><tr><th>Hour</th><th>Blocked</th></tr></thead><tbody>{values.map((v, i) => <tr key={i}><td>{hour(i)}</td><td>{v}</td></tr>)}</tbody></table>
    </figure>
  );
};
