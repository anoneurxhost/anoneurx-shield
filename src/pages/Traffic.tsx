import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, Ban, Pause, Play } from "lucide-react";
import { BlockedChart } from "@/components/BlockedChart";
import { ConnectServer } from "@/components/Connect";
import { Button, Card, Empty, PageHead, SampleNote, Search, Segments, Tag } from "@/components/ui";
import { SEED } from "@/lib/sample";
import { nextSampleHit, useStore } from "@/lib/store";
import type { Hit, Traffic as TrafficData } from "@/lib/types";
import { cx } from "@/lib/ui";

const Kinds = ({ recent }: { recent: Hit[] }) => {
  const kinds = new Map<string, number>();
  for (const h of recent) if (h.blocked) kinds.set(h.blocked, (kinds.get(h.blocked) ?? 0) + 1);
  const list = [...kinds].sort((a, b) => b[1] - a[1]);
  const max = list[0]?.[1] ?? 1;
  return (
    <Card className="p-5">
      <h2 className="font-semibold">Kinds of attack</h2>
      <p className="text-sm text-soft">In the last {recent.length} requests</p>
      {list.length ? (
        <ul className="mt-5 space-y-4">
          {list.map(([k, n]) => (
            <li key={k}><div className="flex justify-between text-sm"><span>{k}</span><span className="tabular-nums text-soft">{n}</span></div><div className="mt-1.5 h-2"><motion.div className="h-full origin-left rounded-r-[4px] bg-accent" initial={{ scaleX: 0 }} animate={{ scaleX: n / max }} transition={{ duration: 0.4 }} /></div></li>
          ))}
        </ul>
      ) : <p className="mt-5 text-soft">None so far.</p>}
    </Card>
  );
};

const VIEWS = ["All", "Blocked"] as const;
const Feed = ({ recent, sample }: { recent: Hit[]; sample: boolean }) => {
  const [held, setHeld] = useState<Hit[] | null>(null);
  const [view, setView] = useState<(typeof VIEWS)[number]>("All");
  const [text, setText] = useState("");
  const next = useRef(SEED);
  useEffect(() => {
    if (!sample || held) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) nextSampleHit(next.current++);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [sample, held]);
  const rows = (held ?? recent).filter((r) => (view === "All" || r.blocked) && `${r.method} ${r.path} ${r.ip} ${r.blocked ?? ""}`.toLowerCase().includes(text.trim().toLowerCase())).slice(0, 14);
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
        <h2 className="mr-auto flex items-center gap-2.5 font-semibold"><span className={cx("h-2 w-2 rounded-full", held ? "bg-faint" : "animate-pulse bg-[rgb(var(--tick-good))]")} /> Requests</h2>
        <Search label="Path or address" value={text} onChange={setText} className="w-full sm:w-52" />
        <Segments label="Requests to show" options={VIEWS} value={view} onChange={setView} />
        <Button onClick={() => setHeld(held ? null : recent)} className="w-28">{held ? <><Play className="ico ico-slide h-4 w-4" /> Resume</> : <><Pause className="ico ico-beat h-4 w-4" /> Pause</>}</Button>
      </div>
      <ul className="divide-y">
        <AnimatePresence initial={false}>
          {rows.map((r) => (
            <motion.li key={r.id} layout="position" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="flex h-11 items-center gap-4 px-4 text-sm">
              <span className="hidden w-16 tabular-nums text-soft sm:block">{new Date(r.at).toLocaleTimeString([], { hour12: false })}</span>
              <span className="min-w-0 flex-1 truncate font-mono text-[13px]"><span className="inline-block w-12 text-soft">{r.method}</span>{r.path}</span>
              <span className="hidden w-36 truncate font-mono text-[13px] text-soft md:block">{r.ip}</span>
              <span className="flex shrink-0 sm:w-40">{r.blocked ? <Tag tone="bg-bad/10 text-bad" icon={Ban}>{r.blocked}</Tag> : <span className="px-2 text-soft">Allowed</span>}</span>
            </motion.li>
          ))}
        </AnimatePresence>
        {!rows.length && <li className="px-4 py-12 text-center text-soft">{recent.length ? "Nothing matches." : "Waiting for the first request."}</li>}
      </ul>
    </Card>
  );
};

const Numbers = ({ t }: { t: TrafficData }) => {
  const blocked = t.blocked.reduce((a, b) => a + b, 0);
  const share = t.requests ? (blocked / t.requests) * 100 : 0;
  return (
    <Card className="p-5">
      <div className="mb-6 flex flex-wrap gap-x-12 gap-y-4">
        {[["Attacks blocked", blocked.toLocaleString("en")], ["Requests", t.requests.toLocaleString("en")], ["Share blocked", `${share.toFixed(share && share < 10 ? 1 : 0)}%`]].map(([l, n]) => <div key={l}><p className="text-sm text-soft">{l}</p><p className="text-[30px] font-semibold leading-tight tracking-tight">{n}</p></div>)}
        <p className="ml-auto text-sm text-soft">Last 24 hours</p>
      </div>
      <h2 className="mb-3 text-sm font-medium">Blocked per hour</h2>
      <BlockedChart values={t.blocked} height={190} />
    </Card>
  );
};

const Traffic = () => {
  const { sample, traffic, servers } = useStore();
  return (
    <>
      <PageHead title="Traffic" text="Attacks are stopped before they reach your app. Real visitors pass straight through." />
      {!traffic ? (
        servers.length
          ? <Empty icon={Activity} title="No traffic yet" text="Your servers are connected. Requests show up here as soon as they arrive." />
          : <Empty icon={Activity} title="Nothing to watch yet" text="Connect the server your site runs on, and each request shows up here as it arrives."><ConnectServer /></Empty>
      ) : (
        <>
          <SampleNote needs="Aegis is in front of your app" />
          <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]"><Numbers t={traffic} /><Kinds recent={traffic.recent} /></div>
          <Feed recent={traffic.recent} sample={sample} />
        </>
      )}
    </>
  );
};
export default Traffic;
