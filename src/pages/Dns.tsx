import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Download, Globe, RefreshCw } from "lucide-react";
import { Button, Card, Empty, PageHead, RecordTable, VerdictTag } from "@/components/ui";
import type { CheckResult, Verdict } from "@/lib/checks";
import { useSite } from "@/lib/store";
import type { Site } from "@/lib/types";
import { useScan } from "@/lib/useScan";
import { ago, buttonClass, cx, download, fullDate } from "@/lib/ui";

const ORDER: Verdict[] = ["fail", "warn", "pass", "skip"];
const WORD: Record<Verdict, string> = { fail: "Fix", warn: "Improve", pass: "OK", skip: "Not needed" };

const report = (site: Site) => {
  const lines = [`# DNS check of ${site.domain}`, "", `Checked ${fullDate(site.scan!.at)} with Aegis Shield.`];
  for (const r of site.scan!.results) {
    lines.push("", `## ${r.title}: ${WORD[r.verdict]}`, "", r.summary, "", r.why);
    if (r.fix) lines.push("", `What to do: ${r.fix}`);
    if (r.record) lines.push("", `    ${r.record.type}  ${r.record.host}  ${r.record.value}`);
  }
  return `${lines.join("\n")}\n`;
};

const Row = ({ r }: { r: CheckResult }) => {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-x-4 gap-y-1 px-card py-row text-left transition-colors hover:bg-edge/5">
        <span className="hidden w-28 shrink-0 sm:block"><VerdictTag verdict={r.verdict} /></span>
        <span className="min-w-0 flex-1"><span className="mb-1.5 block sm:hidden"><VerdictTag verdict={r.verdict} /></span><span className="block font-medium">{r.title}</span><span className="block text-sm text-soft">{r.summary}</span></span>
        <ChevronDown className={cx("h-4 w-4 shrink-0 text-soft transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
            <div className="space-y-4 px-card pb-6 pt-1 sm:pl-[calc(var(--card)+8rem)]">
              <p className="max-w-2xl text-soft">{r.why}</p>
              {!!r.current?.length && <div><h3 className="mb-1.5 text-sm font-medium">Now</h3><ul className="well space-y-1 rounded border px-4 py-2.5 font-mono text-[13px]">{r.current.map((c) => <li key={c} className="break-all">{c}</li>)}</ul></div>}
              {r.fix && <div><h3 className="text-sm font-medium">What to do</h3><p className="mt-0.5 max-w-2xl text-soft">{r.fix}</p></div>}
              {r.record && <RecordTable rows={[["Type", r.record.type], ["Name", r.record.host], ["Value", r.record.value]]} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
};

const Dns = () => {
  const site = useSite();
  const { run, busy, progress, error } = useScan(site);
  if (!site?.verifiedAt) {
    return (
      <>
        <PageHead title="DNS check" />
        <Empty icon={Globe} title={site ? `Verify ${site.domain} first` : "Add your site first"} text="Aegis checks a site after you have proved it's yours.">
          <Link to={site ? `/sites/${site.id}` : "/sites"} className={buttonClass("main")}>{site ? "Finish verifying" : "Add a site"}</Link>
        </Empty>
      </>
    );
  }
  const results = [...(site.scan?.results ?? [])].sort((a, b) => ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict));
  const count = (v: Verdict) => results.filter((r) => r.verdict === v).length;
  return (
    <>
      <PageHead title="DNS check" text={site.scan ? `${site.domain}, checked ${ago(site.scan.at)}` : `Looks at the live DNS records of ${site.domain}.`}>
        {site.scan && <Button onClick={() => download(`${site.domain}-dns-report.md`, report(site), "text/markdown")}><Download className="ico ico-lift h-4 w-4" /> Report</Button>}
        <Button kind="main" onClick={run} disabled={busy}><RefreshCw className={cx("ico h-4 w-4", busy ? "spin" : "ico-turn")} /> {busy ? "Checking" : site.scan ? "Check again" : "Run the check"}</Button>
      </PageHead>
      <div className="mb-gap h-1 overflow-hidden rounded-full" role="progressbar" aria-label="DNS check" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} hidden={!busy}>
        <motion.div className="h-full origin-left bg-accent" animate={{ scaleX: Math.max(progress, 0.06) }} />
      </div>
      {error && <p role="alert" className="mb-gap rounded border !border-bad/40 bg-bad/10 px-4 py-3 text-bad">{error}</p>}
      {site.scan ? (
        <>
          <p className="mb-3 text-soft"><strong className="font-semibold text-text">{count("fail")}</strong> to fix, <strong className="font-semibold text-text">{count("warn")}</strong> to improve, <strong className="font-semibold text-text">{count("pass")}</strong> OK</p>
          <Card className={cx("transition-opacity", busy && "opacity-60")}><ul className="divide-y">{results.map((r) => <Row key={r.id} r={r} />)}</ul></Card>
          <p className="mt-4 text-sm text-soft">This looks at DNS only. It doesn't test your code, pages or servers.</p>
        </>
      ) : !busy && (
        <Empty icon={Globe} title="Nothing checked yet" text="Eight quick checks: email protection, certificates, DNS signatures and forgotten records. Each one that fails comes with the fix." />
      )}
    </>
  );
};
export default Dns;
