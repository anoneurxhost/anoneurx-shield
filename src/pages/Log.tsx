import { useState } from "react";
import { Download, ScrollText } from "lucide-react";
import { Button, Card, Empty, PageHead, Search, Tag } from "@/components/ui";
import { useStore } from "@/lib/store";
import { download } from "@/lib/ui";

/** Quotes a CSV cell, and stops a spreadsheet from running it as a formula. */
const cell = (v: string) => `"${(/^[=+\-@\t]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
const day = (at: number) => {
  const d = new Date(at).toDateString();
  if (d === new Date().toDateString()) return "Today";
  if (d === new Date(Date.now() - 86_400_000).toDateString()) return "Yesterday";
  return new Date(at).toLocaleDateString(undefined, { dateStyle: "long" });
};

const Log = () => {
  const { log } = useStore();
  const [text, setText] = useState("");
  const list = log.filter((e) => `${e.what} ${e.why} ${e.who}`.toLowerCase().includes(text.trim().toLowerCase()));
  const days = [...new Set(list.map((e) => day(e.at)))];
  const save = () => download("aegis-audit-log.csv", [["Time", "Who", "Action", "Reason", "Sample data"], ...list.map((e) => [new Date(e.at).toISOString(), e.who, e.what, e.why, e.sample ? "yes" : "no"])].map((r) => r.map(cell).join(",")).join("\r\n"), "text/csv");
  return (
    <>
      <PageHead title="Audit log" text="Everything done here, with the reason.">
        {log.length > 0 && <><Search label="Search the log" value={text} onChange={setText} className="w-full sm:w-64" /><Button onClick={save} disabled={!list.length}><Download className="ico ico-lift h-4 w-4" /> Export CSV</Button></>}
      </PageHead>
      {!log.length ? <Empty icon={ScrollText} title="Nothing here yet" text="Adding a site, checking its DNS or changing a rule shows up here." /> : !list.length ? <Card className="py-14 text-center text-soft">Nothing matches "{text}".</Card> : (
        <Card className="overflow-hidden">
          {days.map((d) => (
            <section key={d}>
              <h2 className="border-b bg-bg/70 px-5 py-2 text-xs font-medium text-soft">{d}</h2>
              <ol className="divide-y border-b">
                {list.filter((e) => day(e.at) === d).map((e) => (
                  <li key={e.id} className="flex flex-wrap items-baseline gap-x-5 gap-y-0.5 px-5 py-3">
                    <time dateTime={new Date(e.at).toISOString()} className="w-12 text-sm tabular-nums text-soft">{new Date(e.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })}</time>
                    <span className="min-w-0 flex-1 basis-60"><span className="font-medium">{e.what}</span>{e.sample && <span className="ml-2.5"><Tag tone="bg-info/10 text-info">Sample</Tag></span>}<span className="block text-sm text-soft">{e.why}</span></span>
                    <span className="text-sm text-soft">{e.who}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </Card>
      )}
    </>
  );
};
export default Log;
