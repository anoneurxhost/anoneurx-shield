import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "framer-motion";
import { AlertOctagon, AlertTriangle, Bug, Check, ChevronRight, ExternalLink, GitBranch, Info, Loader2, OctagonAlert, X, type LucideIcon } from "lucide-react";
import { ConnectRepo } from "@/components/Connect";
import { Button, Card, Empty, PageHead, SampleNote, Segments, Select, Tag } from "@/components/ui";
import { assignFinding, attempt, removeRepo, setApproved, useStore } from "@/lib/store";
import type { Finding, Severity } from "@/lib/types";
import { ago, buttonClass, cx } from "@/lib/ui";

const SEVERITY: Record<Severity, [LucideIcon, string]> = {
  Critical: [OctagonAlert, "bg-bad/15 text-bad"], High: [AlertOctagon, "bg-bad/10 text-bad"], Medium: [AlertTriangle, "bg-warn/10 text-warn"], Low: [Info, "bg-info/10 text-info"],
};
const RANK = Object.keys(SEVERITY) as Severity[];
const SeverityTag = ({ s }: { s: Severity }) => <Tag tone={SEVERITY[s][1]} icon={SEVERITY[s][0]}>{s}</Tag>;

const Code = ({ label, code, mark, tone }: { label: string; code: string; mark: string; tone: string }) => (
  <div>
    <h3 className="mb-1.5 text-sm font-medium">{label}</h3>
    <pre className={cx("overflow-x-auto rounded border py-2.5 font-mono text-[13px] leading-relaxed", tone)}>{code.split("\n").map((l, i) => <div key={i} className="px-4"><span aria-hidden="true" className="mr-3 select-none opacity-70">{mark}</span>{l}</div>)}</pre>
  </div>
);

const Detail = ({ f, onClose }: { f: Finding; onClose: () => void }) => {
  const { people } = useStore();
  const [busy, setBusy] = useState(false);
  const decide = async () => {
    setBusy(true);
    await attempt(() => setApproved(f, !f.approved), f.approved ? "Approval taken back" : "Fix approved");
    setBusy(false);
  };
  const pull = f.pullRequest?.startsWith("https://") ? f.pullRequest : null;
  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content asChild>
          <motion.div initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="pop fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col !rounded-r-none outline-none sm:inset-y-3">
            <div className="flex items-start gap-4 border-b p-6">
              <div className="min-w-0 flex-1"><SeverityTag s={f.severity} /><Dialog.Title className="mt-3 text-xl font-semibold leading-snug">{f.title}</Dialog.Title><p className="mt-1 break-all font-mono text-[13px] text-soft">{f.file}, line {f.line}</p></div>
              <Dialog.Close aria-label="Close" className="-mr-2 -mt-2 grid h-10 w-10 shrink-0 place-items-center text-soft hover:bg-edge/10 hover:text-text"><X className="ico ico-turn h-5 w-5" /></Dialog.Close>
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <Dialog.Description className="text-soft">{f.why}</Dialog.Description>
              <Code label="Now" code={f.before} mark="−" tone="bg-bad/10" />
              {f.after !== null ? <Code label="Proposed fix" code={f.after} mark="+" tone="bg-good/10" /> : <p className="text-soft">There is no automatic fix for this one yet.</p>}
              {f.checks.length > 0 && <ul className="space-y-1.5">{f.checks.map((c) => <li key={c} className="flex items-center gap-2 text-sm"><Check className="h-4 w-4 text-good" /> {c}</li>)}</ul>}
              <div><h3 className="mb-1.5 text-sm font-medium">Assigned to</h3>
                <Select label="Assigned to" value={f.assignee ?? ""} onChange={(who) => void attempt(() => assignFinding(f, who), who ? `Assigned to ${who}` : "Unassigned")} className="w-56">
                  <option value="">Nobody</option>{[...new Set([...people, ...(f.assignee ? [f.assignee] : [])])].map((p) => <option key={p}>{p}</option>)}
                </Select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t p-6">
              <p className="text-sm text-soft">{pull ? "The fix is ready to merge." : f.approved ? "Approved." : f.after === null ? "Fix it in your code. The next scan closes it." : "Nothing changes until you approve."}</p>
              {pull ? <a href={pull} target="_blank" rel="noreferrer" className={buttonClass("main")}>Open pull request <ExternalLink className="ico ico-lift h-4 w-4" /></a>
                : f.after !== null && <Button kind={f.approved ? "plain" : "main"} disabled={busy} onClick={decide}>{f.approved ? "Take back approval" : <><Check className="ico ico-beat h-4 w-4" /> Approve fix</>}</Button>}
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

const Repos = () => {
  const { repos } = useStore();
  if (!repos.length) return null;
  return (
    <Card className="mb-gap divide-y">
      {repos.map((r) => (
        <div key={r.id} className="flex items-center gap-3 px-card py-2.5">
          <GitBranch className="h-4 w-4 shrink-0 text-soft" />
          <div className="min-w-0 flex-1 leading-snug"><p className="truncate font-medium">{r.name}</p><p className={cx("text-sm", r.status === "failed" ? "text-bad" : "text-soft")}>{r.status === "scanning" ? "Scanning now" : r.status === "failed" ? (r.error ?? "The last scan failed") : r.scannedAt ? `Scanned ${ago(r.scannedAt)}` : "Not scanned yet"}</p></div>
          {r.status === "scanning" && <Loader2 className="spin h-4 w-4 text-accent-text" />}
          <Button kind="quiet" onClick={() => void attempt(() => removeRepo(r.id), `${r.name} disconnected`)}>Disconnect</Button>
        </div>
      ))}
    </Card>
  );
};

const VIEWS = ["Open", "Approved", "All"] as const;
const Findings = () => {
  const { sample, findings, repos } = useStore();
  const [view, setView] = useState<(typeof VIEWS)[number]>("Open");
  const [open, setOpen] = useState<string | null>(null);
  const list = findings.filter((f) => view === "All" || f.approved === (view === "Approved")).sort((a, b) => RANK.indexOf(a.severity) - RANK.indexOf(b.severity));
  const shown = findings.find((f) => f.id === open);
  const on = sample || repos.length > 0;
  return (
    <>
      <PageHead title="Findings" text="Problems in your code, worst first. Each one comes with a fix to review.">
        {on && <Segments label="Show" options={VIEWS} value={view} onChange={setView} />}
        {repos.length > 0 && <ConnectRepo kind="plain">Add repository</ConnectRepo>}
      </PageHead>
      {!on ? <Empty icon={Bug} title="No repository connected" text="Choose the repositories Aegis may read. It then checks your code and its dependencies on every change."><ConnectRepo /></Empty> : (
        <>
          <SampleNote needs="a repository is connected" />
          <Repos />
          <Card>
            <ul className="divide-y">
              {list.map((f) => (
                <li key={f.id}>
                  <button type="button" onClick={() => setOpen(f.id)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-card py-row text-left transition-colors hover:bg-edge/5 sm:flex-nowrap">
                    <span className="w-24 shrink-0"><SeverityTag s={f.severity} /></span>
                    <span className="min-w-0 flex-1 basis-60"><span className="block font-medium">{f.title}</span><span className="block truncate text-sm text-soft">{f.kind}, {f.file}</span></span>
                    {f.assignee && <span className="text-sm text-soft">{f.assignee}</span>}
                    {f.approved && <Tag tone="bg-good/10 text-good" icon={Check}>Approved</Tag>}
                    <ChevronRight className="ico ico-slide hidden h-4 w-4 text-soft sm:block" />
                  </button>
                </li>
              ))}
              {!list.length && <li className="px-card py-12 text-center text-soft">{repos.some((r) => r.status === "scanning") && !findings.length ? "The first scan is running." : view === "Approved" ? "Nothing approved yet." : "Nothing left to fix."}</li>}
            </ul>
          </Card>
        </>
      )}
      {shown && <Detail f={shown} onClose={() => setOpen(null)} />}
    </>
  );
};
export default Findings;
