import { Download, ScrollText } from "lucide-react";
import { Button, Card, Empty, PageHead, Tag } from "@/components/ui";
import { useStore } from "@/lib/store";
import { ago, download, fullDate } from "@/lib/ui";

/** Quotes a CSV cell, and stops a spreadsheet from running it as a formula. */
const cell = (v: string) => `"${(/^[=+\-@\t]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

const Log = () => {
  const { log } = useStore();
  const save = () => download("aegis-audit-log.csv", [["Time", "Who", "Action", "Reason", "Sample data"], ...log.map((e) => [new Date(e.at).toISOString(), e.who, e.what, e.why, e.sample ? "yes" : "no"])].map((r) => r.map(cell).join(",")).join("\r\n"), "text/csv");
  return (
    <>
      <PageHead title="Audit log" text="Everything done in this dashboard, with the reason.">
        {log.length > 0 && <Button onClick={save}><Download className="ico ico-lift h-4 w-4" /> Export CSV</Button>}
      </PageHead>
      {!log.length ? <Empty icon={ScrollText} title="Nothing here yet" text="Adding a site, checking its DNS or changing a rule shows up here." /> : (
        <Card>
          <ol className="divide-y">
            {log.map((e) => (
              <li key={e.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 px-card py-row">
                <span className="min-w-0 flex-1 basis-60"><span className="font-medium">{e.what}</span>{e.sample && <span className="ml-2.5"><Tag tone="bg-info/10 text-info">Sample</Tag></span>}<span className="block text-sm text-soft">{e.why}</span></span>
                <span className="text-sm text-soft">{e.who}</span>
                <time dateTime={new Date(e.at).toISOString()} title={fullDate(e.at)} className="text-sm text-soft sm:w-32 sm:text-right">{ago(e.at)}</time>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </>
  );
};
export default Log;
