import { useEffect, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { GitBranch, Loader2, Plus, X } from "lucide-react";
import { LIVE } from "@/lib/session";
import { attempt, connectRepo, enrollServer, useStore } from "@/lib/store";
import { buttonClass, EARLY_ACCESS } from "@/lib/ui";
import { Shield } from "./Shield";
import { Button, CopyButton } from "./ui";

const OPEN = "aegis:enroll";

/** Preview: nothing can be connected yet, so say where to ask for it. */
const Ask = () => <a href={EARLY_ACCESS} className={buttonClass("main")}>Request early access</a>;

export const ConnectRepo = ({ kind = "main", children = "Connect a repository" }: { kind?: "main" | "plain"; children?: ReactNode }) => {
  const [busy, setBusy] = useState(false);
  if (!LIVE) return <Ask />;
  const go = async () => {
    setBusy(true);
    const ok = await attempt(async () => {
      const url = new URL((await connectRepo()).url);
      if (url.origin !== "https://github.com") throw new Error("That address isn't GitHub, so we didn't open it.");
      window.location.assign(url);
    });
    if (!ok) setBusy(false);
  };
  return <Button kind={kind} onClick={go} disabled={busy}>{busy ? <Loader2 className="spin h-4 w-4" /> : <GitBranch className="ico ico-turn h-4 w-4" />} {children}</Button>;
};

const Enroll = () => {
  const { servers } = useStore();
  const [before] = useState(() => new Set(servers.map((s) => s.id)));
  const [reply, setReply] = useState<{ command: string; expiresAt: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [expired, setExpired] = useState(false);
  const ask = async () => {
    setFailed(false);
    setExpired(false);
    setReply(null);
    if (!(await attempt(async () => setReply(await enrollServer())))) setFailed(true);
  };
  useEffect(() => {
    // Each command works once, so make it only when the window opens.
    let stale = false;
    enrollServer().then((r) => !stale && setReply(r), () => !stale && setFailed(true));
    return () => { stale = true; };
  }, []);
  useEffect(() => {
    if (!reply) return;
    const timer = window.setTimeout(() => setExpired(true), Math.max(reply.expiresAt - Date.now(), 0));
    return () => window.clearTimeout(timer);
  }, [reply]);
  const added = servers.find((s) => !before.has(s.id));

  if (added) {
    return (
      <div className="flex flex-col items-center py-4 text-center" role="status">
        <Shield ok className="h-20 w-20 text-good" />
        <p className="mt-4 text-lg font-semibold">{added.name} is connected</p>
        <p className="mt-1 text-soft">Its first check is running now.</p>
        <Dialog.Close asChild><Button kind="main" className="mt-6">Done</Button></Dialog.Close>
      </div>
    );
  }
  if (failed || expired) {
    return <div className="py-4"><p role="alert" className="text-soft">{failed ? "We couldn't make a command for you." : "This command has expired. Commands stop working after a while to keep your account safe."}</p><Button kind="main" className="mt-5" onClick={ask}>{failed ? "Try again" : "Make a new one"}</Button></div>;
  }
  return (
    <>
      <p className="text-soft">Run this on the server, in a terminal with administrator rights. It works once.</p>
      <div className="mt-4 flex items-start gap-2 rounded border bg-bg p-1.5 pl-4">
        <code className="min-h-[2.5rem] flex-1 break-all py-1.5 font-mono text-[13px] leading-relaxed">{reply?.command ?? "Preparing your command"}</code>
        {reply && <CopyButton value={reply.command} label="command" />}
      </div>
      <p className="mt-5 flex items-center gap-2.5 text-sm text-soft"><Loader2 className="spin h-4 w-4" /> Waiting for the server to connect</p>
    </>
  );
};

export const ConnectServer = ({ kind = "main", children = "Add a server" }: { kind?: "main" | "plain"; children?: ReactNode }) =>
  LIVE ? <Button kind={kind} onClick={() => window.dispatchEvent(new Event(OPEN))}><Plus className="ico ico-turn h-4 w-4" /> {children}</Button> : <Ask />;

/** Lives in the shell, because the page behind it changes as soon as the server connects. */
export const EnrollDialog = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, []);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content aria-describedby={undefined} className="pop fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 p-6 outline-none">
          <div className="mb-3 flex items-center justify-between gap-4"><Dialog.Title className="text-lg font-semibold">Add a server</Dialog.Title><Dialog.Close aria-label="Close" className="-mr-2 grid h-10 w-10 place-items-center text-soft hover:bg-text/[0.06]"><X className="ico ico-turn h-5 w-5" /></Dialog.Close></div>
          <Enroll />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
