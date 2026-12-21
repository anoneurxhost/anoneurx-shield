import { Check, Server, X } from "lucide-react";
import { Card, NotConnected, PageHead, SampleNote } from "@/components/ui";
import { SERVER_FIX, SERVERS } from "@/lib/sample";
import { useStore } from "@/lib/store";

const Servers = () => {
  const { sample } = useStore();
  return (
    <>
      <PageHead title="Servers" text="Each server is compared with a secure baseline, and attackers' addresses are banned." />
      {!sample ? <NotConnected icon={Server} title="No server connected" text="Install the lightweight Aegis agent on a server to watch and harden it." /> : (
        <>
          <SampleNote needs="the Aegis agent runs on a server" />
          <div className="grid gap-gap md:grid-cols-2 xl:grid-cols-3">
            {SERVERS.map((s) => {
              const checks = Object.entries(s.checks);
              return (
                <Card key={s.name} className="p-card">
                  <div className="flex items-baseline justify-between gap-3"><h2 className="font-mono text-[15px] font-semibold">{s.name}</h2><span className="text-sm text-soft">{s.place}</span></div>
                  <p className="mt-1 text-sm text-soft">{checks.filter(([, ok]) => ok).length} of {checks.length} settings are right</p>
                  <ul className="mt-4 space-y-2.5">
                    {checks.map(([name, ok]) => (
                      <li key={name} className="flex gap-2.5">
                        {ok ? <Check aria-label="OK" className="mt-1 h-4 w-4 shrink-0 text-good" /> : <X aria-label="Needs work" className="mt-1 h-4 w-4 shrink-0 text-bad" />}
                        <span>{name}{!ok && <span className="block text-sm text-soft">{SERVER_FIX[name]}</span>}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 border-t pt-3 text-sm text-soft">{s.bans} addresses banned today</p>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </>
  );
};
export default Servers;
