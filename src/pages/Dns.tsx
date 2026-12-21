import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Download, ExternalLink, Network, RefreshCw } from "lucide-react";
import { Strip } from "@/components/Strip";
import { Button, Card, Empty, PageHead, RecordTable, VerdictTag } from "@/components/ui";
import type { CheckResult, Verdict } from "@/lib/checks";
import { providerOf } from "@/lib/dns";
import { useSite } from "@/lib/store";
import type { Site } from "@/lib/types";
import { useScan } from "@/lib/useScan";
import { useWide } from "@/lib/useWide";
import { dnsTicks } from "@/lib/ticks";
import { ago, buttonClass, cx, download, fullDate } from "@/lib/ui";

const GROUPS: [Verdict, string][] = [["fail", "To fix"], ["warn", "Could be better"], ["pass", "OK"], ["skip", "Not needed"]];

const report = (site: Site) => {
  const word = Object.fromEntries(GROUPS);
  const lines = [`# DNS check of ${site.domain}`, "", `Checked ${fullDate(site.scan!.at)} with Aegis Shield.`];
  for (const r of site.scan!.results) {
    lines.push("", `## ${r.title}: ${word[r.verdict]}`, "", r.summary, "", r.why);
    if (r.fix) lines.push("", `What to do: ${r.fix}`);
    if (r.record) lines.push("", `    ${r.record.type}  ${r.record.host}  ${r.record.value}`);
  }
  return `${lines.join("\n")}\n`;
};

const Block = ({ title, children }: { title: string; children: ReactNode }) => <div><h3 className="mb-1.5 text-sm font-semibold">{title}</h3>{children}</div>;
const Detail = ({ r, site }: { r: CheckResult; site: Site }) => {
  const provider = providerOf(site.nameservers);
  return (
    <div className="space-y-5">
      <p className="max-w-prose text-soft">{r.why}</p>
      {!!r.current?.length && <Block title="Now"><ul className="space-y-1 rounded border bg-bg px-3.5 py-2.5 font-mono text-[13px]">{r.current.map((c) => <li key={c} className="break-all">{c}</li>)}</ul></Block>}
      {r.fix && <Block title="What to do"><p className="max-w-prose text-soft">{r.fix}</p></Block>}
      {r.record && <RecordTable rows={[["Type", r.record.type], ["Name", r.record.host], ["Value", r.record.value]]} />}
      {r.id === "owner" && r.verdict !== "pass" ? <Link to={`/sites/${site.id}`} className={buttonClass("main")}>Show the record</Link>
        : r.fix && provider?.url && <a href={provider.url} target="_blank" rel="noreferrer" className={buttonClass()}>Open {provider.name} <ExternalLink className="ico ico-lift h-4 w-4" /></a>}
    </div>
  );
};

const Results = ({ site, busy }: { site: Site; busy: boolean }) => {
  const wide = useWide();
  const [params, setParams] = useSearchParams();
  const results = GROUPS.flatMap(([v]) => site.scan!.results.filter((r) => r.verdict === v));
  const asked = results.find((r) => r.id === params.get("check"));
  const shown = asked ?? (wide ? results[0] : undefined);
  const pick = (r: CheckResult) => setParams(!wide && r === shown ? {} : { check: r.id }, { replace: true });
  return (
    <div className={cx("grid items-start gap-4 transition-opacity xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]", busy && "opacity-60")}>
      <Card className="overflow-hidden">
        <div className="border-b px-4 py-3.5"><Strip ticks={dnsTicks(site.scan!.results)} /></div>
        {GROUPS.map(([v, name]) => {
          const list = results.filter((r) => r.verdict === v);
          return !list.length ? null : (
            <section key={v}>
              <h2 className="flex justify-between bg-bg/70 px-4 py-2 text-xs font-medium text-soft">{name}<span className="tabular-nums">{list.length}</span></h2>
              <ul className="divide-y border-b last:border-b-0">
                {list.map((r) => {
                  const on = r === shown;
                  return (
                    <li key={r.id}>
                      <button type="button" onClick={() => pick(r)} aria-expanded={wide ? undefined : on} aria-current={wide && on ? "true" : undefined} className={cx("flex w-full items-center gap-3 !rounded-none px-4 py-3 text-left", on && wide ? "bg-accent/10" : "row")}>
                        <span className="min-w-0 flex-1"><span className="block font-medium">{r.title}</span><span className={cx("block text-sm text-soft", wide && "truncate")}>{r.summary}</span></span>
                        <ChevronRight className={cx("ico ico-slide h-4 w-4 shrink-0 text-faint transition-transform", !wide && on && "rotate-90")} />
                      </button>
                      <AnimatePresence initial={false}>
                        {!wide && on && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden"><div className="px-4 pb-5 pt-1"><Detail r={r} site={site} /></div></motion.div>}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </Card>
      {wide && shown && (
        <Card className="sticky top-0 p-6">
          <motion.div key={shown.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            <VerdictTag verdict={shown.verdict} />
            <h2 className="mt-3 text-xl font-semibold tracking-tight">{shown.title}</h2>
            <p className="mb-5 mt-1">{shown.summary}</p>
            <Detail r={shown} site={site} />
          </motion.div>
        </Card>
      )}
    </div>
  );
};

const Dns = () => {
  const site = useSite();
  const { run, busy, progress, error } = useScan(site);
  if (!site?.verifiedAt) {
    return (
      <>
        <PageHead title="DNS" />
        <Empty icon={Network} title={site ? `Verify ${site.domain} first` : "Add your site first"} text="Aegis checks a site after you have proved it's yours.">
          <Link to={site ? `/sites/${site.id}` : "/sites"} className={buttonClass("main")}>{site ? "Finish verifying" : "Add a site"}</Link>
        </Empty>
      </>
    );
  }
  return (
    <>
      <PageHead title="DNS" text={site.scan ? `${site.domain}, checked ${ago(site.scan.at)}` : `The live DNS records of ${site.domain}`}>
        {site.scan && <Button onClick={() => download(`${site.domain}-dns-report.md`, report(site), "text/markdown")}><Download className="ico ico-lift h-4 w-4" /> Report</Button>}
        <Button kind="main" onClick={run} disabled={busy}><RefreshCw className={cx("ico h-4 w-4", busy ? "spin" : "ico-turn")} /> {busy ? "Checking" : site.scan ? "Check again" : "Run the check"}</Button>
      </PageHead>
      {busy && <div className="mb-4 h-1 overflow-hidden rounded-full bg-text/[0.08]" role="progressbar" aria-label="DNS check" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}><motion.div className="h-full origin-left bg-accent" initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(progress, 0.06) }} /></div>}
      {error && <p role="alert" className="mb-4 rounded bg-bad/10 px-4 py-3 text-bad">{error}</p>}
      {site.scan ? <Results site={site} busy={busy} /> : !busy && <Empty icon={Network} title="Nothing checked yet" text="Eight quick checks: fake email, certificates, DNS signatures and forgotten records. Each problem comes with the fix." />}
    </>
  );
};
export default Dns;
