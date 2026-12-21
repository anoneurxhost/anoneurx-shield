import { Link } from "react-router-dom";
import { ChevronRight, Clock, Globe, ShieldAlert, ShieldCheck } from "lucide-react";
import { AddSite } from "@/components/AddSite";
import { Strip } from "@/components/Strip";
import { Card, PageHead, Tag } from "@/components/ui";
import { proofLost, useStore } from "@/lib/store";
import { dnsTicks } from "@/lib/ticks";
import { ago } from "@/lib/ui";

const Sites = () => {
  const { sites } = useStore();
  return (
    <>
      <PageHead title="Sites" text="Aegis only works on sites you have proved are yours." />
      {sites.length > 0 && (
        <Card className="mb-4 overflow-hidden">
          <ul className="divide-y">
            {sites.map((s) => (
              <li key={s.id}>
                <Link to={`/sites/${s.id}`} className="row flex flex-wrap items-center gap-x-5 gap-y-3 !rounded-none px-5 py-4">
                  <Globe className="ico ico-flip h-5 w-5 shrink-0 text-faint" />
                  <div className="min-w-0 flex-1 basis-40"><p className="truncate font-medium">{s.domain}</p><p className="text-sm text-soft">Added {ago(s.addedAt)}</p></div>
                  <div className="w-32">{s.scan && <Strip ticks={dnsTicks(s.scan.results)} />}</div>
                  <span className="sm:w-36">{proofLost(s) ? <Tag tone="bg-bad/10 text-bad" icon={ShieldAlert}>Record missing</Tag> : s.verifiedAt ? <Tag tone="bg-good/10 text-good" icon={ShieldCheck}>Verified</Tag> : <Tag tone="bg-warn/10 text-warn" icon={Clock}>Add the record</Tag>}</span>
                  <ChevronRight className="ico ico-slide hidden h-4 w-4 text-faint sm:block" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card className="p-5 sm:p-6"><AddSite /></Card>
    </>
  );
};
export default Sites;
