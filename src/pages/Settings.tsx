import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Download, Trash2 } from "lucide-react";
import { Button, Card, PageHead, Segments, Switch } from "@/components/ui";
import { attempt, eraseAll, exportAll, setName, setSample, useStore } from "@/lib/store";
import { LIVE, signOut, useSession } from "@/lib/session";
import { setLook, useLook, type Mode } from "@/lib/theme";
import { download, toast } from "@/lib/ui";

const MODES: { value: Mode; label: string }[] = [{ value: "auto", label: "Auto" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }];

const Row = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-4"><div className="max-w-lg flex-1 basis-60"><h2 className="font-medium">{title}</h2><p className="text-sm text-soft">{text}</p></div>{children}</div>
);

const Settings = () => {
  const { name, sample } = useStore();
  const session = useSession();
  const { mode } = useLook();
  return (
    <>
      <PageHead title="Settings" />
      <Card className="divide-y">
        {LIVE ? <Row title={session?.user.name || "Your account"} text={session?.user.email ?? ""}><Button onClick={() => signOut()}>Sign out</Button></Row> : <>
        <Row title="Your name" text="Shown in the audit log."><input aria-label="Your name" value={name} maxLength={60} autoComplete="name" placeholder="You" onChange={(e) => setName(e.target.value)} className="field h-9 w-56 px-3 text-sm" /></Row>
        <Row title="Sample data" text="Shows how findings, traffic and servers will look."><Switch label="Sample data" on={sample} onChange={(on) => { setSample(on); toast(on ? "Sample data shown" : "Sample data hidden"); }} /></Row>
        </>}
        <Row title="Appearance" text="Auto follows your device."><Segments label="Appearance" options={MODES} value={mode} onChange={(m, el) => setLook({ mode: m }, el)} /></Row>
        <Row title="Your data" text={LIVE ? "A copy of your sites, results, rules and log." : "Sites, results and rules are kept in this browser only. Clearing its site data deletes them."}><Button onClick={() => download("aegis-shield.json", exportAll(), "application/json")}><Download className="ico ico-lift h-4 w-4" /> Download</Button></Row>
        <Row title="Delete everything" text={LIVE ? "Removes your sites, servers, repositories, rules and log from Aegis." : "Removes your sites, results, rules and log from this browser."}>
          <Dialog.Root>
            <Dialog.Trigger asChild><Button kind="danger"><Trash2 className="ico ico-wiggle h-4 w-4" /> Delete</Button></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
              <Dialog.Content className="pop fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 p-6 outline-none">
                <Dialog.Title className="text-lg font-semibold">Delete everything?</Dialog.Title>
                <Dialog.Description className="mt-2 text-soft">This can't be undone. {LIVE ? "Your Anoneurx account stays." : "Your appearance setting stays."}</Dialog.Description>
                <div className="mt-6 flex justify-end gap-2"><Dialog.Close asChild><Button>Keep my data</Button></Dialog.Close><Dialog.Close asChild><Button kind="danger" onClick={() => void attempt(eraseAll, "Everything deleted")}>Delete everything</Button></Dialog.Close></div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </Row>
      </Card>
    </>
  );
};
export default Settings;
