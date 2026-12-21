import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "framer-motion";
import { ArrowRight, ExternalLink, Loader2, Trash2 } from "lucide-react";
import { Shield } from "@/components/Shield";
import { Button, Card, PageHead, RecordTable } from "@/components/ui";
import { hostIn, providerOf } from "@/lib/dns";
import { challengeName, challengeValue, type Ownership } from "@/lib/ownership";
import { attempt, proofLost, removeSite, selectSite, useStore, verifySite } from "@/lib/store";
import type { Site } from "@/lib/types";
import { LIVE } from "@/lib/session";
import { buttonClass, fullDate } from "@/lib/ui";

const RETRY = 20;

const RemoveSite = ({ site }: { site: Site }) => {
  const navigate = useNavigate();
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild><Button kind="quiet"><Trash2 className="ico ico-wiggle h-4 w-4" /> Remove</Button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content className="pop fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 p-6 outline-none">
          <Dialog.Title className="text-lg font-semibold">Remove {site.domain}?</Dialog.Title>
          <Dialog.Description className="mt-2 text-soft">Its checks and rules are deleted. You will need a new DNS record to add it again.</Dialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <Dialog.Close asChild><Button>Keep it</Button></Dialog.Close>
            <Button kind="danger" onClick={async () => { if (await attempt(() => removeSite(site), `${site.domain} removed`)) navigate("/sites"); }}>Remove site</Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4">
    <span className="grid h-8 w-8 place-items-center rounded-full bg-edge/10 text-sm font-semibold tabular-nums">{n}</span>
    <div className="pb-9 pt-0.5"><h2 className="text-lg font-semibold">{title}</h2><div className="mt-2 text-soft">{children}</div></div>
  </li>
);

const Verify = ({ site }: { site: Site }) => {
  const [result, setResult] = useState<Ownership | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const check = useCallback(async () => {
    setBusy(true);
    setLeft(null);
    setError(null);
    try {
      // The shield needs a moment to be seen working.
      const [r] = await Promise.all([verifySite(site), new Promise((done) => setTimeout(done, 900))]);
      if (!alive.current) return;
      setResult(r);
      if (r.state === "verified") return;
    } catch (e) {
      if (!alive.current) return;
      setError(e instanceof Error ? e.message : "The check stopped. Try again.");
    }
    setBusy(false);
    setLeft(RETRY);
  }, [site]);

  // After the first check, keep looking while the tab is open and visible.
  useEffect(() => {
    if (left === null) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (left <= 1) void check();
      else setLeft(left - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [left, check]);

  const provider = providerOf(site.nameservers);
  const name = challengeName(site.domain);
  return (
    <div className="grid gap-x-12 gap-y-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <ol>
        <Step n={1} title="Copy this record">
          <RecordTable rows={[["Type", "TXT"], ["Name", hostIn(site.zone, name)], ["Value", challengeValue(site.token)]]} />
          <p className="mt-3 text-sm">If your provider asks for the full name, use <code className="break-all font-mono text-[13px] text-text">{name}</code>. Leave TTL as it is.</p>
        </Step>
        <Step n={2} title={provider ? `Add it at ${provider.name}` : "Add it where your DNS is managed"}>
          <p>Open the DNS settings of <strong className="font-medium text-text">{site.zone}</strong>, create a new record and paste the three values.</p>
          {provider?.url
            ? <a href={provider.url} target="_blank" rel="noreferrer" className={buttonClass("plain", "mt-4")}>Open {provider.name} <ExternalLink className="ico ico-lift h-4 w-4" /></a>
            : !provider && <p className="mt-2 text-sm">Its nameservers are <span className="font-mono text-[13px] text-text">{site.nameservers.join(", ")}</span>.</p>}
        </Step>
        <Step n={3} title="Check it">
          <p>Save the record first. If we look too early, DNS can remember for a while that it wasn't there.</p>
          <Button kind="main" onClick={check} disabled={busy} className="mt-4 min-w-[13rem]">
            {busy ? <><Loader2 className="spin h-4 w-4" /> Checking DNS</> : result || error ? "Check again" : "I've added the record"}
          </Button>
        </Step>
      </ol>
      <Card className="flex flex-col items-center self-start p-card py-8 text-center xl:sticky xl:top-4">
        <Shield ok={false} busy={busy} className={`h-24 w-24 ${busy ? "text-accent-text" : "text-faint"}`} />
        <div aria-live="polite" className="mt-5 w-full">
          <p className="text-lg font-semibold">
            {busy ? "Looking for your record" : error ? "Couldn't check" : result?.state === "wrong" ? "The value doesn't match" : result?.state === "missing" ? "Not there yet" : "Waiting for your record"}
          </p>
          <p className="mt-1.5 text-sm text-soft">
            {busy ? "Asking two public DNS services."
              : error ? error
              : result?.state === "wrong" ? <>We found <code className="break-all font-mono text-xs text-text">{result.found}</code>. Replace it with the value in step 1.</>
              : result?.state === "missing" ? `New records usually show up within minutes${result.wait ? `, or up to ${result.wait} if DNS remembered the old answer` : ""}.`
              : "Nothing has been checked yet."}
          </p>
        </div>
        {left !== null && !busy && <p className="mt-4 text-sm tabular-nums text-soft">Checking again in {left}s</p>}
        <p className="mt-6 border-t pt-4 text-xs text-soft">{LIVE ? "Aegis keeps looking after you close this page." : "Lookups go to Cloudflare and Google, which see the domain name you check."}</p>
      </Card>
    </div>
  );
};

const Verified = ({ site }: { site: Site }) => (
  <Card className="flex flex-col items-center px-6 py-14 text-center">
    <motion.div initial={{ scale: 0.85 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}><Shield ok={!proofLost(site)} className={`h-28 w-28 ${proofLost(site) ? "text-bad" : "text-good"}`} /></motion.div>
    <h2 className="mt-5 text-xl font-semibold">{proofLost(site) ? "Your record is missing" : `${site.domain} is yours`}</h2>
    <p className="mt-1.5 max-w-md text-soft">{proofLost(site) ? "The last check didn't find it. Add the record below again, then check the DNS." : `Verified ${fullDate(site.verifiedAt!)}. Keep the DNS record in place, because it stays your proof.`}</p>
    <Link to="/dns" onClick={() => selectSite(site.id)} className={buttonClass("main", "mt-7")}>Check its DNS <ArrowRight className="ico ico-slide h-4 w-4" /></Link>
    <details open={proofLost(site)} className="mt-9 w-full max-w-xl text-left">
      <summary className="cursor-pointer text-center text-sm text-soft hover:text-text">Show the record</summary>
      <div className="mt-3"><RecordTable rows={[["Type", "TXT"], ["Name", hostIn(site.zone, challengeName(site.domain))], ["Value", challengeValue(site.token)]]} /></div>
    </details>
  </Card>
);

const SiteDetail = () => {
  const { id } = useParams();
  const site = useStore().sites.find((s) => s.id === id);
  if (!site) return <Navigate to="/sites" replace />;
  return (
    <>
      <PageHead title={site.verifiedAt ? site.domain : `Prove ${site.domain} is yours`} text={site.verifiedAt ? undefined : "Only the owner of a domain can change its DNS. Adding one record proves that's you."}>
        <RemoveSite site={site} />
      </PageHead>
      {site.verifiedAt ? <Verified site={site} /> : <Verify key={site.id} site={site} />}
    </>
  );
};
export default SiteDetail;
