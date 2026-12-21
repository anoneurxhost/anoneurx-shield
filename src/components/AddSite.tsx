import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import { DnsError, findZone, parseDomain } from "@/lib/dns";
import { addSite, useStore } from "@/lib/store";
import { Button } from "./ui";

export const AddSite = () => {
  const { sites } = useStore();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const domain = parseDomain(text);
    if (!domain) return setError("Enter a domain name such as example.com.");
    const known = sites.find((s) => s.domain === domain);
    if (known) return navigate(`/sites/${known.id}`);
    setBusy(true);
    setError(null);
    try {
      const { zone, nameservers } = await findZone(domain);
      navigate(`/sites/${addSite(domain, zone, nameservers).id}`);
    } catch (err) {
      setError(err instanceof DnsError ? err.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate className="w-full max-w-xl text-left">
      <label htmlFor="domain" className="mb-2 block font-medium">Your domain</label>
      <div className="flex flex-wrap gap-2">
        <input
          id="domain" name="domain" value={text} onChange={(e) => { setText(e.target.value); setError(null); }}
          placeholder="example.com" inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false}
          aria-invalid={!!error} aria-describedby="domain-help"
          className="well h-11 min-w-0 flex-1 basis-56 border px-4 placeholder:text-faint focus:border-accent aria-[invalid=true]:border-bad"
        />
        <Button type="submit" kind="main" disabled={busy} className="h-11 min-w-[8.5rem]">
          {busy ? <><Loader2 className="spin h-4 w-4" /> Looking it up</> : <>Add site <ArrowRight className="ico ico-slide h-4 w-4" /></>}
        </Button>
      </div>
      <p id="domain-help" role={error ? "alert" : undefined} className={`mt-2 text-sm ${error ? "text-bad" : "text-soft"}`}>
        {error ?? "You will prove it's yours in the next step."}
      </p>
    </form>
  );
};
