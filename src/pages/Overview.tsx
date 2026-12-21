import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bug, FlaskConical, Server } from "lucide-react";
import { AddSite } from "@/components/AddSite";
import { BlockedChart } from "@/components/BlockedChart";
import { Shield } from "@/components/Shield";
import { Button, Card, PageHead, Tag, VerdictTag } from "@/components/ui";
import { proofLost, useSite, useStore } from "@/lib/store";
import type { Site } from "@/lib/types";
import { useScan } from "@/lib/useScan";
import { ago, buttonClass } from "@/lib/ui";

const More = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-text hover:underline">{children} <ArrowRight className="ico ico-slide h-3.5 w-3.5" /></Link>
);

const Welcome = () => (
  <Card className="grid items-center gap-x-10 gap-y-6 p-6 sm:p-10 md:grid-cols-[minmax(0,1fr)_auto]">
    <div>
      <h2 className="text-2xl font-semibold tracking-tight">Start with your domain</h2>
      <p className="mb-7 mt-2 max-w-lg text-soft">Prove a site is yours with one DNS record. Aegis then checks its DNS and shows you how to fix what it finds.</p>
      <AddSite />
    </div>
    <Shield ok={false} className="hidden h-44 w-44 text-accent-text/70 md:block" />
  </Card>
);

const SiteCard = ({ site }: { site: Site }) => {
  const { run, busy, error } = useScan(site);
  const open = site.scan?.results.filter((r) => r.verdict === "fail" || r.verdict === "warn") ?? [];
  if (!site.verifiedAt) {
    return (
      <Card className="flex flex-wrap items-center gap-6 p-card sm:p-7">
        <Shield ok={false} className="h-16 w-16 text-faint" />
        <div className="min-w-0 flex-1 basis-60"><h2 className="break-words text-xl font-semibold">{site.domain}</h2><p className="text-soft">Add its DNS record to prove it's yours.</p></div>
        <Link to={`/sites/${site.id}`} className={buttonClass("main")}>Finish verifying</Link>
      </Card>
    );
  }
  const lost = proofLost(site);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 p-card sm:p-7">
        <Shield ok={!lost} busy={busy} className={`h-16 w-16 ${lost ? "text-bad" : "text-good"}`} />
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="break-words text-xl font-semibold">{site.domain}</h2>
          <p className="text-soft">{busy ? "Checking its DNS" : lost ? "Its ownership record is gone, so it no longer counts as proved." : !site.scan ? "Verified. Its DNS hasn't been checked yet." : `${open.length ? `${open.length} DNS ${open.length === 1 ? "record needs" : "records need"} attention` : "Its DNS is in good shape"}, checked ${ago(site.scan.at)}`}</p>
        </div>
        <Button kind={site.scan ? "plain" : "main"} onClick={run} disabled={busy}>{site.scan ? "Check again" : "Check its DNS"}</Button>
      </div>
      {error && <p role="alert" className="border-t px-card py-3 text-bad">{error}</p>}
      {open.length > 0 && (
        <ul className="divide-y border-t">
          {open.slice(0, 3).map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-card py-row sm:px-7"><span className="w-28"><VerdictTag verdict={r.verdict} /></span><span className="font-medium">{r.title}</span><span className="basis-full text-sm text-soft md:flex-1 md:basis-0 md:text-right">{r.summary}</span></li>
          ))}
          <li className="px-card py-3 sm:px-7"><More to="/dns">See every check</More></li>
        </ul>
      )}
    </Card>
  );
};

const Overview = () => {
  const { sample, findings, servers, traffic, repos } = useStore();
  const site = useSite();
  const waiting = findings.filter((f) => !f.approved);
  const failing = servers.flatMap((s) => s.checks.filter((c) => !c.ok).map((c) => `${s.name}: ${c.name.toLowerCase()}`));
  const code = sample || repos.length > 0;
  return (
    <>
      <PageHead title="Overview" />
      {site ? <SiteCard site={site} /> : <Welcome />}
      <section className="mt-10">
        <div className="mb-4 flex flex-wrap items-center gap-3"><h2 className="text-lg font-semibold">{sample ? "What Aegis will watch" : "What Aegis watches"}</h2>{sample && <Tag tone="bg-info/10 text-info" icon={FlaskConical}>Sample data</Tag>}</div>
        <div className="grid gap-gap lg:grid-cols-2">
          {traffic && (
            <Card className="p-card lg:col-span-2">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-medium">Attacks blocked in the last 24 hours</h3><More to="/traffic">Live traffic</More></div>
              <BlockedChart values={traffic.blocked} />
            </Card>
          )}
          <Card className="p-card">
            <div className="flex items-center gap-3"><Bug className="h-5 w-5 text-accent-text" /><h3 className="font-medium">{!code ? "Your code" : waiting.length ? `${waiting.length} ${waiting.length === 1 ? "finding is" : "findings are"} open` : "Nothing to fix in your code"}</h3></div>
            {!code ? <p className="mb-4 mt-2 text-soft">Connect a repository to find bugs before you ship.</p> : <ul className="mb-4 mt-3 space-y-1.5 text-soft">{waiting.slice(0, 3).map((f) => <li key={f.id} className="truncate">{f.title}</li>)}</ul>}
            <More to="/findings">{code ? "Review findings" : "Connect a repository"}</More>
          </Card>
          <Card className="p-card">
            <div className="flex items-center gap-3"><Server className="h-5 w-5 text-accent-text" /><h3 className="font-medium">{!servers.length ? "Your servers" : failing.length ? `${failing.length} server ${failing.length === 1 ? "setting" : "settings"} to tighten` : "Your servers are in good shape"}</h3></div>
            {!servers.length ? <p className="mb-4 mt-2 text-soft">Connect a server to block attacks and check its settings.</p> : <ul className="mb-4 mt-3 space-y-1.5 text-soft">{failing.slice(0, 3).map((f) => <li key={f} className="truncate">{f}</li>)}</ul>}
            <More to="/servers">{servers.length ? "See servers" : "Connect a server"}</More>
          </Card>
        </div>
      </section>
    </>
  );
};
export default Overview;
