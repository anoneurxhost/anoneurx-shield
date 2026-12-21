import * as Dialog from "@radix-ui/react-dialog";
import { Check, Loader2, Server, Trash2, X } from "lucide-react";
import { ConnectServer } from "@/components/Connect";
import { Strip } from "@/components/Strip";
import { Button, Card, Empty, PageHead, SampleNote } from "@/components/ui";
import { LIVE } from "@/lib/session";
import { attempt, removeServer, useStore } from "@/lib/store";
import type { ServerInfo } from "@/lib/types";
import { serverTicks } from "@/lib/ticks";
import { ago } from "@/lib/ui";

const Remove = ({ s }: { s: ServerInfo }) => (
  <Dialog.Root>
    <Dialog.Trigger aria-label={`Remove ${s.name}`} title="Remove" className="-mr-2 grid h-9 w-9 place-items-center text-soft hover:bg-text/[0.06] hover:text-text"><Trash2 className="ico ico-wiggle h-4 w-4" /></Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
      <Dialog.Content className="pop fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 p-6 outline-none">
        <Dialog.Title className="text-lg font-semibold">Remove {s.name}?</Dialog.Title>
        <Dialog.Description className="mt-2 text-soft">Aegis stops watching it and its agent can no longer connect. Your server keeps running.</Dialog.Description>
        <div className="mt-6 flex justify-end gap-2"><Dialog.Close asChild><Button>Keep it</Button></Dialog.Close><Button kind="danger" onClick={() => void attempt(() => removeServer(s.id), `${s.name} removed`)}>Remove server</Button></div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);

const Servers = () => {
  const { sample, servers } = useStore();
  return (
    <>
      <PageHead title="Servers" text="Compared with a secure baseline. Attackers' addresses are banned.">{servers.length > 0 && LIVE && <ConnectServer kind="plain" />}</PageHead>
      {!servers.length ? <Empty icon={Server} title="No server connected" text="Install the small Aegis agent on a server to watch and harden it."><ConnectServer /></Empty> : (
        <>
          <SampleNote needs="the Aegis agent runs on a server" />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {servers.map((s) => (
              <Card key={s.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><h2 className="truncate font-mono text-[15px] font-semibold">{s.name}</h2><p className="truncate text-sm text-soft">{s.system}</p></div>
                  {!sample && <Remove s={s} />}
                </div>
                <p className="mt-2 flex items-center gap-2 text-sm"><span className={`h-2 w-2 rounded-full ${s.online ? "bg-good" : "bg-bad"}`} />{s.online ? "Connected" : `Not reachable, last seen ${ago(s.seenAt)}`}</p>
                {s.checks.length > 0 && <Strip ticks={serverTicks([s])} className="mt-4" />}
                {s.checks.length ? (
                  <ul className="mt-4 space-y-2.5">
                    {s.checks.map((c) => (
                      <li key={c.id} className="flex gap-2.5">
                        {c.ok ? <Check aria-label="OK" className="mt-1 h-4 w-4 shrink-0 text-good" /> : <X aria-label="Needs work" className="mt-1 h-4 w-4 shrink-0 text-bad" />}
                        <span>{c.name}{!c.ok && c.detail && <span className="block text-sm text-soft">{c.detail}</span>}</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-4 flex items-center gap-2 text-soft"><Loader2 className="spin h-4 w-4" /> First check is running</p>}
                <p className="mt-5 border-t pt-3 text-sm text-soft">{s.bansToday} {s.bansToday === 1 ? "address" : "addresses"} banned today</p>
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  );
};
export default Servers;
