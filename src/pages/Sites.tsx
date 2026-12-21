import { Link } from "react-router-dom";
import { ChevronRight, Clock, ShieldAlert, ShieldCheck } from "lucide-react";
import { AddSite } from "@/components/AddSite";
import { Card, PageHead, Tag } from "@/components/ui";
import { proofLost, useStore } from "@/lib/store";
import { ago } from "@/lib/ui";

const Sites = () => {
  const { sites } = useStore();
  return (
    <>
      <PageHead title="Sites" text="Aegis only works on sites you have proved are yours." />
      <Card className="p-card"><AddSite /></Card>
      {sites.length > 0 && (
        <Card className="mt-gap divide-y">
          {sites.map((s) => (
            <Link key={s.id} to={`/sites/${s.id}`} className="flex items-center gap-4 px-card py-3.5 transition-colors hover:bg-edge/5">
              <div className="min-w-0 flex-1"><p className="truncate font-medium">{s.domain}</p><p className="text-sm text-soft">Added {ago(s.addedAt)}</p></div>
              {proofLost(s) ? <Tag tone="bg-bad/10 text-bad" icon={ShieldAlert}>Record missing</Tag> : s.verifiedAt ? <Tag tone="bg-good/10 text-good" icon={ShieldCheck}>Verified</Tag> : <Tag tone="bg-warn/10 text-warn" icon={Clock}>Add the record</Tag>}
              <ChevronRight className="ico ico-slide h-4 w-4 text-soft" />
            </Link>
          ))}
        </Card>
      )}
    </>
  );
};
export default Sites;
