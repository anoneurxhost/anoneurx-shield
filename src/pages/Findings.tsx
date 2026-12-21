import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "framer-motion";
import { AlertOctagon, AlertTriangle, Bug, Check, ChevronRight, ExternalLink, GitBranch, Info, Loader2, OctagonAlert, X, type LucideIcon } from "lucide-react";
import { ConnectRepo } from "@/components/Connect";
import { Button, Card, Empty, PageHead, SampleNote, Search, Segments, Select, Tag } from "@/components/ui";
import { assignFinding, attempt, removeRepo, setApproved, useStore } from "@/lib/store";
import type { Finding, Severity } from "@/lib/types";
import { ago, buttonClass, cx } from "@/lib/ui";
import { useWide } from "@/lib/useWide";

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

const Detail = ({ f, close }: { f: Finding; close: ReactNode }) => {
  const { people } = useStore();
  const [busy, setBusy] = useState(false);
  const decide = async () => {
    setBusy(true);
    await attempt(() => setApproved(f, !f.approved), f.approved ? "Approval taken back" : "Fix approved");
    setBusy(false);
  };
  const pull = f.pullRequest?.startsWith("https://") ? f.pullRequest : null;
  return (
    <>
      <div className="flex items-start gap-4 border-b p-5">
        <div className="min-w-0 flex-1"><SeverityTag s={f.severity} /><h2 className="mt-3 text-xl font-semibold leading-snug tracking-tight">{f.title}</h2><p className="mt-1 break-all font-mono text-[13px] text-soft">{f.file}, line {f.line}</p></div>
        {close}
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
        <p className="max-w-prose text-soft">{f.why}</p>
        <Code label="Now" code={f.before} mark="−" tone="bg-bad/[0.07]" />
        {f.after !== null ? <Code label="Proposed fix" code={f.after} mark="+" tone="bg-good/[0.08]" /> : <p className="text-soft">There is no automatic fix for this one yet.</p>}
        {f.checks.length > 0 && <ul className="flex flex-wrap gap-x-6 gap-y-1.5">{f.checks.map((c) => <li key={c} className="flex items-center gap-2 text-sm"><Check className="h-4 w-4 text-good" /> {c}</li>)}</ul>}
        <div><h3 className="mb-1.5 text-sm font-medium">Assigned to</h3>
          <Select label="Assigned to" value={f.assignee ?? ""} onChange={(who) => void attempt(() => assignFinding(f, who), who ? `Assigned to ${who}` : "Unassigned")} className="w-56">
            <option value="">Nobody</option>{[...new Set([...people, ...(f.assignee ? [f.assignee] : [])])].map((p) => <option key={p}>{p}</option>)}
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t p-5">
        <p className="text-sm text-soft">{pull ? "The fix is ready to merge." : f.approved ? "Approved." : f.after === null ? "Fix it in your code. The next scan closes it." : "Nothing changes until you approve."}</p>
        {pull ? <a href={pull} target="_blank" rel="noreferrer" className={buttonClass("main")}>Open pull request <ExternalLink className="ico ico-lift h-4 w-4" /></a>
          : f.after !== null && <Button kind={f.approved ? "plain" : "main"} disabled={busy} onClick={decide}>{f.approved ? "Take back approval" : <><Check className="ico ico-beat h-4 w-4" /> Approve fix</>}</Button>}
      </div>
    </>
  );
};

const Repos = () => {
  const { repos } = useStore();
  if (!repos.length) return null;
  return (
    <Card className="mb-4 divide-y">
      {repos.map((r) => (
        <div key={r.id} className="flex items-center gap-3 px-4 py-2.5">
          <GitBranch className="h-4 w-4 shrink-0 text-soft" />
          <div className="min-w-0 flex-1 leading-snug"><p className="truncate font-medium">{r.name}</p><p className={cx("text-sm", r.status === "failed" ? "text-bad" : "text-soft")}>{r.status === "scanning" ? "Scanning now" : r.status === "failed" ? (r.error ?? "The last scan failed") : r.scannedAt ? `Scanned ${ago(r.scannedAt)}` : "Not scanned yet"}</p></div>
          {r.status === "scanning" && <Loader2 className="spin h-4 w-4 text-accent" />}
          <Button kind="quiet" onClick={() => void attempt(() => removeRepo(r.id), `${r.name} disconnected`)}>Disconnect</Button>
        </div>
      ))}
    </Card>
  );
};

const VIEWS = ["Open", "Approved", "All"] as const;
const closeClass = "-mr-1.5 -mt-1.5 grid h-9 w-9 shrink-0 place-items-center text-soft hover:bg-text/[0.06] hover:text-text";

const Findings = () => {
  const { sample, findings, repos } = useStore();
  const wide = useWide();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<(typeof VIEWS)[number]>("Open");
  const [severity, setSeverity] = useState<Severity | "">("");
  const [text, setText] = useState("");
  const list = findings
    .filter((f) => (view === "All" || f.approved === (view === "Approved")) && (!severity || f.severity === severity) && `${f.title} ${f.kind} ${f.file}`.toLowerCase().includes(text.trim().toLowerCase()))
    .sort((a, b) => RANK.indexOf(a.severity) - RANK.indexOf(b.severity));
  const shown = findings.find((f) => f.id === params.get("open"));
  const open = (id?: string) => setParams(id ? { open: id } : {}, { replace: true });
  const close = () => open();
  /** Up and down move through the list while the details stay open. */
  const step = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const rows = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    const next = rows[rows.indexOf(document.activeElement as HTMLButtonElement) + (e.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;
    e.preventDefault();
    next.focus();
    if (wide && shown) next.click();
  };
  const filtered = !!text || !!severity;
  return (
    <>
      <PageHead title="Code" text="Problems in your code, worst first, each with a fix to review.">{repos.length > 0 && <ConnectRepo kind="plain">Add repository</ConnectRepo>}</PageHead>
      {!sample && !repos.length ? <Empty icon={Bug} title="No repository connected" text="Choose the repositories Aegis may read. It then checks your code and its dependencies on every change."><ConnectRepo /></Empty> : (
        <>
          <SampleNote needs="a repository is connected" />
          <Repos />
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Search label="Search findings" value={text} onChange={setText} className="w-full sm:w-64" />
            <Segments label="Show" options={VIEWS} value={view} onChange={setView} />
            <Select label="Severity" value={severity} onChange={(v) => setSeverity(v as Severity | "")} className="w-40"><option value="">Any severity</option>{RANK.map((r) => <option key={r}>{r}</option>)}</Select>
          </div>
          <div className={cx("grid items-start gap-4", wide && shown && "grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]")}>
            <Card className="overflow-hidden">
              <ul className="divide-y" onKeyDown={step}>
                {list.map((f) => (
                  <li key={f.id}>
                    <button type="button" onClick={() => open(f.id)} aria-current={f === shown ? "true" : undefined} className={cx("flex w-full flex-wrap items-center gap-x-4 gap-y-2 !rounded-none px-4 py-3 text-left sm:flex-nowrap", f === shown ? "bg-accent/10" : "row")}>
                      <span className="w-24 shrink-0"><SeverityTag s={f.severity} /></span>
                      <span className="min-w-0 flex-1 basis-60"><span className="block truncate font-medium">{f.title}</span><span className="block truncate text-sm text-soft">{f.kind}, <span className="font-mono text-[13px]">{f.file}</span></span></span>
                      {f.assignee && <span className="text-sm text-soft">{f.assignee}</span>}
                      {f.approved && <Tag tone="bg-good/10 text-good" icon={Check}>Approved</Tag>}
                      <ChevronRight className="ico ico-slide hidden h-4 w-4 shrink-0 text-faint sm:block" />
                    </button>
                  </li>
                ))}
                {!list.length && <li className="px-4 py-14 text-center text-soft">{filtered ? "Nothing matches these filters." : repos.some((r) => r.status === "scanning") && !findings.length ? "The first scan is running." : view === "Approved" ? "Nothing approved yet." : "Nothing left to fix."}</li>}
              </ul>
            </Card>
            {wide && shown && (
              <motion.section key="detail" aria-label="Finding" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="panel sticky top-0 flex max-h-[calc(100dvh-6.5rem)] flex-col">
                <Detail key={shown.id} f={shown} close={<button type="button" aria-label="Close" onClick={close} className={closeClass}><X className="ico ico-turn h-5 w-5" /></button>} />
              </motion.section>
            )}
          </div>
        </>
      )}
      <Dialog.Root open={!wide && !!shown} onOpenChange={(o) => !o && close()}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
          <Dialog.Content aria-describedby={undefined} asChild>
            <motion.div initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l bg-surface outline-none">
              <Dialog.Title className="sr-only">Finding</Dialog.Title>
              {shown && <Detail f={shown} close={<Dialog.Close aria-label="Close" className={closeClass}><X className="ico ico-turn h-5 w-5" /></Dialog.Close>} />}
            </motion.div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
};
export default Findings;
