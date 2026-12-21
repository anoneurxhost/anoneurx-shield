import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Bug, ChevronRight, FlaskConical, Globe, Network, RefreshCw, Server, type LucideIcon } from "lucide-react";
import { AddSite } from "@/components/AddSite";
import { BlockedChart } from "@/components/BlockedChart";
import { Shield } from "@/components/Shield";
import { Strip } from "@/components/Strip";
import { Button, Tag } from "@/components/ui";
import { CHECK_COUNT } from "@/lib/checks";
import { nextSteps, type Step } from "@/lib/steps";
import { proofLost, useSite, useStore } from "@/lib/store";
import type { Site } from "@/lib/types";
import { useScan } from "@/lib/useScan";
import { useTitle } from "@/lib/useTitle";
import { codeTicks, dnsTicks, serverTicks, type Tick } from "@/lib/ticks";
import { ago, buttonClass, cx } from "@/lib/ui";

const Sample = () => <Tag tone="bg-info/10 text-info" icon={FlaskConical}>Sample</Tag>;
const PanelHead = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="flex h-12 items-center justify-between gap-3 border-b px-5"><h2 className="font-semibold">{title}</h2>{children}</div>
);
const More = ({ to, children }: { to: string; children: ReactNode }) => <Link to={to} className="inline-flex items-center gap-1.5 text-sm font-medium text-soft hover:text-text">{children} <ArrowRight className="ico ico-slide h-3.5 w-3.5" /></Link>;

const Welcome = () => (
  <section className="panel grid lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
    <div className="p-6 sm:p-9">
      <h1 className="text-[28px] font-semibold leading-tight tracking-tight">Find out how safe your site is</h1>
      <p className="mb-7 mt-2 max-w-lg text-soft">Start with your domain. It takes one DNS record and about two minutes.</p>
      <AddSite />
    </div>
    <ol className="space-y-6 border-t bg-bg/60 p-6 sm:p-9 lg:border-l lg:border-t-0">
      {[["Prove it's yours", "Add one record to your DNS."], ["See what's open", "Eight checks run in a few seconds."], ["Fix it", "Copy the right record for each problem."]].map(([t, d], i) => (
        <li key={t} className="flex gap-4"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border bg-surface text-sm font-semibold tabular-nums">{i + 1}</span><div><p className="font-medium">{t}</p><p className="text-sm text-soft">{d}</p></div></li>
      ))}
    </ol>
  </section>
);

const Layer = ({ to, icon: Icon, name, state, sample, children }: { to: string; icon: LucideIcon; name: string; state: string; sample?: boolean; children: ReactNode }) => (
  <Link to={to} className="row block !rounded-none px-5 py-4 max-sm:border-t sm:border-l sm:first:border-l-0">
    <div className="flex h-6 items-center gap-2"><Icon className="h-4 w-4 text-soft" /><span className="text-sm font-medium">{name}</span>{sample && <span className="ml-auto"><Sample /></span>}</div>
    <div className="mt-3 h-6">{children}</div>
    <p className="mt-2.5 text-sm text-soft">{state}</p>
  </Link>
);
const Nothing = () => <div className="h-6 rounded-[4px] border border-dashed !border-faint/40" />;
const summary = (ticks: Tick[]) => `${ticks.filter((t) => t.state === "pass").length} of ${ticks.filter((t) => t.state !== "skip").length} OK`;

const headline = (site: Site): [title: string, text: string, ok: boolean] => {
  if (!site.verifiedAt) return [`Prove ${site.domain} is yours`, "Aegis starts checking as soon as your DNS record is found.", false];
  if (proofLost(site)) return ["Your ownership record is missing", `${site.domain} no longer counts as proved. Put the DNS record back.`, false];
  if (!site.scan) return [`${site.domain} is verified`, "Run the first check to see how safe its DNS is.", true];
  const count = (v: string) => site.scan!.results.filter((r) => r.verdict === v).length;
  const [fix, improve] = [count("fail"), count("warn")];
  if (fix) return [`${fix} ${fix === 1 ? "problem" : "problems"} to fix on ${site.domain}`, improve ? `${improve} more could be better.` : "Everything else is in order.", false];
  if (improve) return [`${site.domain} is in good shape`, `${improve} ${improve === 1 ? "setting" : "settings"} could be better.`, true];
  return [`${site.domain} passes every DNS check`, "Check again after you change your DNS.", true];
};

const Status = ({ site }: { site: Site }) => {
  const s = useStore();
  const { run, busy, progress, error } = useScan(site);
  const [title, text, ok] = headline(site);
  const lost = proofLost(site);
  const dns = dnsTicks(site.scan?.results ?? []);
  const code = codeTicks(s.findings);
  const hosts = serverTicks(s.servers);
  const blocked = s.traffic?.blocked ?? [];
  const max = Math.max(...blocked, 1);
  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4 p-5 sm:p-6">
        <Shield ok={ok} busy={busy} className={cx("h-14 w-14 shrink-0", busy ? "text-accent" : ok ? "text-good" : !site.verifiedAt ? "text-faint" : "text-bad")} />
        <div className="min-w-0 flex-1 basis-64">
          <h1 className="break-words text-[24px] font-semibold leading-tight tracking-tight">{title}</h1>
          <p className="mt-1 text-soft">{busy ? `Checking, ${Math.round(progress * CHECK_COUNT)} of ${CHECK_COUNT} done` : <>{text}{site.scan && <> Checked {ago(site.scan.at)}.</>}</>}</p>
          {error && <p role="alert" className="mt-1 text-bad">{error}</p>}
        </div>
        {!site.verifiedAt || lost
          ? <Link to={`/sites/${site.id}`} className={buttonClass("main")}>{lost ? "Show the record" : "Finish verifying"}</Link>
          : <Button kind={site.scan ? "plain" : "main"} onClick={run} disabled={busy}><RefreshCw className={cx("ico h-4 w-4", busy ? "spin" : "ico-turn")} /> {site.scan ? "Check again" : "Run first check"}</Button>}
      </div>
      <div className="grid border-t sm:grid-cols-2 sm:[&>*:nth-child(n+3)]:border-t xl:grid-cols-4 xl:[&>*:nth-child(n+3)]:border-t-0">
        <Layer to="/dns" icon={Network} name="DNS" state={dns.length ? summary(dns) : site.verifiedAt ? "Not checked yet" : "After you verify"}>{dns.length ? <Strip ticks={dns} /> : <Nothing />}</Layer>
        <Layer to="/findings" icon={Bug} name="Code" sample={s.sample} state={code.length ? `${code.filter((t) => t.state !== "pass").length} open` : s.repos.length ? "Nothing to fix" : "Connect a repository"}>{code.length ? <Strip ticks={code} /> : <Nothing />}</Layer>
        <Layer to="/traffic" icon={Globe} name="Traffic" sample={s.sample} state={s.traffic ? `${blocked.reduce((a, b) => a + b, 0).toLocaleString("en")} attacks blocked in 24 hours` : "Connect a server"}>
          {s.traffic ? <div aria-hidden="true" className="flex h-6 items-end gap-[2px]">{blocked.map((v, i) => <span key={i} className="grow max-w-[8px] flex-1 rounded-t-[2px] bg-accent" style={{ height: `${Math.max((v / max) * 100, 6)}%`, animationDelay: `${i * 12}ms` }} />)}</div> : <Nothing />}
        </Layer>
        <Layer to="/servers" icon={Server} name="Servers" sample={s.sample} state={hosts.length ? summary(hosts) : s.servers.length ? "First check is running" : "Connect a server"}>{hosts.length ? <Strip ticks={hosts} /> : <Nothing />}</Layer>
      </div>
    </section>
  );
};

const AREA: Record<Step["area"], LucideIcon> = { Site: Globe, DNS: Network, Code: Bug, Server: Server };
const Steps = ({ steps, preview }: { steps: Step[]; preview: boolean }) => (
  <section className="panel min-w-0">
    <PanelHead title={preview ? "What Aegis finds" : "Do next"}>{steps.length > 0 && !preview && <span className="text-sm tabular-nums text-soft">{steps.length} open</span>}</PanelHead>
    {steps.length ? (
      <ul className="divide-y">
        {steps.slice(0, 6).map((s, i) => {
          const Icon = AREA[s.area];
          return (
            <motion.li key={s.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04, duration: 0.3 }}>
              <Link to={s.to} className="row flex items-center gap-3.5 !rounded-none px-5 py-3">
                <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded", s.urgent ? "bg-bad/10 text-bad" : "bg-warn/10 text-warn")}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><span className="flex items-center gap-2"><span className="truncate font-medium">{s.title}</span><span className="sr-only">{s.urgent ? "Urgent" : "Improve"}</span></span><span className="block truncate text-sm text-soft">{s.text}</span></span>
                {s.sample && <Sample />}
                <ChevronRight className="ico ico-slide h-4 w-4 shrink-0 text-faint" />
              </Link>
            </motion.li>
          );
        })}
      </ul>
    ) : <p className="px-5 py-12 text-center text-soft">Nothing to do. We'll list problems here when they show up.</p>}
  </section>
);

const Activity = () => {
  const { log } = useStore();
  return (
    <section className="panel min-w-0">
      <PanelHead title="Activity">{log.length > 0 && <More to="/log">All</More>}</PanelHead>
      {log.length ? (
        <ol className="space-y-4 p-5">
          {log.slice(0, 6).map((e, i, a) => (
            <li key={e.id} className="relative flex gap-3.5">
              {i < a.length - 1 && <span aria-hidden="true" className="absolute left-[3.5px] top-4 h-full w-px bg-line" />}
              <span aria-hidden="true" className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-faint" />
              <div className="min-w-0 text-sm"><p className="font-medium">{e.what}</p><p className="text-soft">{e.why}, {ago(e.at)}</p></div>
            </li>
          ))}
        </ol>
      ) : <p className="px-5 py-12 text-center text-soft">What you do here is listed, with the reason.</p>}
    </section>
  );
};

const Overview = () => {
  const s = useStore();
  const site = useSite();
  useTitle("Overview");
  return (
    <div className="space-y-4">
      {site ? <Status site={site} /> : <Welcome />}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]"><Steps steps={nextSteps(s, site)} preview={!site && s.sample} /><Activity /></div>
      {s.traffic && (
        <section className="panel">
          <PanelHead title="Attacks blocked, last 24 hours"><span className="flex items-center gap-4">{s.sample && <Sample />}<More to="/traffic">Watch live</More></span></PanelHead>
          <div className="p-5"><BlockedChart values={s.traffic.blocked} height={180} /></div>
        </section>
      )}
    </div>
  );
};
export default Overview;
