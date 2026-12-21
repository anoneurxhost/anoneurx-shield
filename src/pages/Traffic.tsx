import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, Ban, Pause, Play } from "lucide-react";
import { BlockedChart } from "@/components/BlockedChart";
import { ConnectServer } from "@/components/Connect";
import { Button, Card, Empty, PageHead, SampleNote, Tag } from "@/components/ui";
import { nextSampleHit, useStore } from "@/lib/store";
import type { Hit } from "@/lib/types";

const Feed = ({ recent, sample }: { recent: Hit[]; sample: boolean }) => {
  const [held, setHeld] = useState<Hit[] | null>(null);
  const next = useRef(8);
  useEffect(() => {
    if (!sample || held) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) nextSampleHit(next.current++);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [sample, held]);
  const rows = (held ?? recent).slice(0, 10);
  return (
    <Card className="mt-gap overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b px-card py-3">
        <h2 className="flex items-center gap-2.5 font-medium"><span className={`h-2 w-2 rounded-full ${held ? "bg-faint" : "animate-pulse bg-good"}`} /> Requests</h2>
        <Button kind="quiet" onClick={() => setHeld(held ? null : recent)}>{held ? <><Play className="ico ico-slide h-4 w-4" /> Resume</> : <><Pause className="ico ico-beat h-4 w-4" /> Pause</>}</Button>
      </div>
      <ul className="divide-y">
        <AnimatePresence initial={false}>
          {rows.map((r) => (
            <motion.li key={r.id} layout initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className={`flex h-12 items-center gap-4 px-card text-sm ${r.blocked ? "bg-bad/[0.07]" : ""}`}>
              <span className="hidden w-16 tabular-nums text-soft sm:block">{new Date(r.at).toLocaleTimeString([], { hour12: false })}</span>
              <span className="min-w-0 flex-1 truncate font-mono text-[13px]"><span className="text-soft">{r.method}</span> {r.path}</span>
              <span className="hidden w-36 truncate font-mono text-[13px] text-soft md:block">{r.ip}</span>
              <span className="flex justify-end sm:w-44">{r.blocked ? <Tag tone="bg-bad/10 text-bad" icon={Ban}>{r.blocked}</Tag> : <span className="text-soft">Allowed</span>}</span>
            </motion.li>
          ))}
        </AnimatePresence>
        {!rows.length && <li className="px-card py-10 text-center text-soft">Waiting for the first request.</li>}
      </ul>
    </Card>
  );
};

const Traffic = () => {
  const { sample, traffic, servers } = useStore();
  return (
    <>
      <PageHead title="Live traffic" text="Attacks are stopped before they reach your app. Real visitors pass straight through." />
      {!traffic ? (
        servers.length
          ? <Empty icon={Activity} title="No traffic yet" text="Your servers are connected. Requests show up here as soon as they arrive." />
          : <Empty icon={Activity} title="Nothing to watch yet" text="Connect the server your site runs on, and each request shows up here as it arrives."><ConnectServer /></Empty>
      ) : (
        <>
          <SampleNote needs="Aegis is in front of your app" />
          <Card className="p-card">
            <div className="mb-5 flex flex-wrap gap-x-12 gap-y-3">
              {([["Blocked in 24 hours", traffic.blocked.reduce((a, b) => a + b, 0)], ["Requests in 24 hours", traffic.requests]] as const).map(([l, n]) => <div key={l}><p className="text-sm text-soft">{l}</p><p className="text-3xl font-semibold tracking-tight">{n.toLocaleString("en")}</p></div>)}
            </div>
            <h2 className="mb-3 text-sm font-medium">Blocked per hour</h2>
            <BlockedChart values={traffic.blocked} height={190} />
          </Card>
          <Feed recent={traffic.recent} sample={sample} />
        </>
      )}
    </>
  );
};
export default Traffic;
