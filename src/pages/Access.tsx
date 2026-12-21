import { Navigate } from "react-router-dom";
import { Check, Clock, UserCheck } from "lucide-react";
import { Button, Card, Empty, PageHead, Tag } from "@/components/ui";
import { useSession } from "@/lib/session";
import { attempt, setAccess, useStore } from "@/lib/store";
import type { Member } from "@/lib/types";
import { ago } from "@/lib/ui";

const Row = ({ m, self }: { m: Member; self: boolean }) => (
  <li className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-3.5">
    <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/15 text-sm font-semibold uppercase text-accent">{(m.name || m.email).slice(0, 1)}</span>
    <div className="min-w-0 flex-1 basis-48"><p className="truncate font-medium">{m.name || m.email}{self && <span className="font-normal text-soft"> (you)</span>}</p><p className="truncate text-sm text-soft">{m.email}</p></div>
    {m.admin ? <Tag tone="bg-accent/10 text-accent">Admin</Tag> : m.allowed ? <Tag tone="bg-good/10 text-good" icon={Check}>Has access</Tag> : <Tag tone="bg-warn/10 text-warn" icon={Clock}>Asked {ago(m.askedAt)}</Tag>}
    <span className="flex w-36 justify-end">
      {!m.admin && <Button kind={m.allowed ? "danger" : "main"} onClick={() => void attempt(() => setAccess(m, !m.allowed), m.allowed ? `${m.name || m.email} no longer has access` : `${m.name || m.email} can now sign in`)}>{m.allowed ? "Remove access" : <><UserCheck className="ico ico-beat h-4 w-4" /> Approve</>}</Button>}
    </span>
  </li>
);

const Access = () => {
  const { me, members } = useStore();
  const session = useSession();
  if (!me.admin) return <Navigate to="/" replace />;
  const groups = [["Waiting for you", members.filter((m) => !m.allowed)], ["Can use the dashboard", members.filter((m) => m.allowed)]] as const;
  return (
    <>
      <PageHead title="Access" text="Only the accounts you approve can open this dashboard." />
      {!members.length ? <Empty icon={UserCheck} title="No requests yet" text="When someone signs in and asks for access, you approve them here." /> : (
        <Card className="overflow-hidden">
          {groups.map(([name, list]) => list.length > 0 && (
            <section key={name}><h2 className="flex justify-between border-b bg-bg/70 px-5 py-2 text-xs font-medium text-soft">{name}<span className="tabular-nums">{list.length}</span></h2><ul className="divide-y border-b">{list.map((m) => <Row key={m.id} m={m} self={m.email === session?.user.email} />)}</ul></section>
          ))}
        </Card>
      )}
    </>
  );
};
export default Access;
