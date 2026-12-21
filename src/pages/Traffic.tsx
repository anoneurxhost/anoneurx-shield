import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, Ban, Pause, Play } from "lucide-react";
import { BlockedChart } from "@/components/BlockedChart";
import { Button, Card, NotConnected, PageHead, SampleNote, Tag } from "@/components/ui";
import { BLOCKED, hit, REQUESTS, type Hit } from "@/lib/sample";
import { useStore } from "@/lib/store";

const Feed = () => {
  const [on, setOn] = useState(true);
  const next = useRef(8);
  const [rows, setRows] = useState<Hit[]>(() => Array.from({ length: 8 }, (_, i) => hit(7 - i)));
  useEffect(() => {
    if (!on) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setRows((r) => [hit(next.current++), ...r].slice(0, 8));
    }, 2200);
    return () => window.clearInterval(timer);
  }, [on]);
  return (
    <Card className="mt-gap overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b px-card py-3">
        <h2 className="flex items-center gap-2.5 font-medium"><span className={`h-2 w-2 rounded-full ${on ? "animate-pulse bg-good" : "bg-faint"}`} /> Requests</h2>
        <Button kind="quiet" onClick={() => setOn(!on)}>{on ? <><Pause className="ico ico-beat h-4 w-4" /> Pause</> : <><Play className="ico ico-slide h-4 w-4" /> Resume</>}</Button>
      </div>
      <ul className="divide-y">
        <AnimatePresence initial={false}>
          {rows.map((r) => (
            <motion.li key={r.id} layout initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className={`flex h-12 items-center gap-4 px-card text-sm ${r.blocked ? "bg-bad/[0.07]" : ""}`}>
              <span className="hidden w-16 tabular-nums text-soft sm:block">{r.time}</span>
              <span className="min-w-0 flex-1 truncate font-mono text-[13px]"><span className="text-soft">{r.method}</span> {r.path}</span>
              <span className="hidden w-32 font-mono text-[13px] text-soft md:block">{r.ip}</span>
              <span className="flex justify-end sm:w-44">{r.blocked ? <Tag tone="bg-bad/10 text-bad" icon={Ban}>{r.blocked}</Tag> : <span className="text-soft">Allowed</span>}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </Card>
  );
};

const Traffic = () => {
  const { sample } = useStore();
  const blocked = BLOCKED.reduce((a, b) => a + b, 0);
  return (
    <>
      <PageHead title="Live traffic" text="Attacks are stopped before they reach your app. Real visitors pass straight through." />
      {!sample ? <NotConnected icon={Activity} title="No app connected" text="Aegis inspects each request once it sits in front of your app." /> : (
        <>
          <SampleNote needs="Aegis is in front of your app" />
          <Card className="p-card">
            <div className="mb-5 flex flex-wrap gap-x-12 gap-y-3">
              {[["Blocked in 24 hours", blocked], ["Requests in 24 hours", REQUESTS]].map(([l, n]) => <div key={l}><p className="text-sm text-soft">{l}</p><p className="text-3xl font-semibold tracking-tight">{n.toLocaleString("en")}</p></div>)}
            </div>
            <h2 className="mb-3 text-sm font-medium">Blocked per hour</h2>
            <BlockedChart values={BLOCKED} height={190} />
          </Card>
          <Feed />
        </>
      )}
    </>
  );
};
export default Traffic;
