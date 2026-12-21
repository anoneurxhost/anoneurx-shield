import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { Bug, CornerDownLeft, Globe, Moon, Network, Plus, RefreshCw, Search, Server, type LucideIcon } from "lucide-react";
import { attempt, scanSite, selectSite, useSite, useStore } from "@/lib/store";
import { toggleTheme } from "@/lib/theme";
import { cx } from "@/lib/ui";
import { PAGES } from "./nav";

interface Hit { id: string; group: string; label: string; note?: string; icon: LucideIcon; words?: string; run: () => void }

/** Search and commands, from anywhere with Ctrl+K. */
export const Palette = () => {
  const s = useStore();
  const site = useSite();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);

  useEffect(() => {
    // Clear the last search as it opens, not after: a fast typist is already typing by then.
    const show = () => {
      setText("");
      setAt(0);
      setOpen(true);
    };
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) setOpen(false);
        else show();
      }
    };
    window.addEventListener("aegis:palette", show);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("aegis:palette", show);
      window.removeEventListener("keydown", key);
    };
  }, [open]);

  const pages = useMemo(() => PAGES.filter((p) => !p.admin || s.me.admin), [s.me.admin]);
  const all = useMemo<Hit[]>(() => [
    ...pages.map((p) => ({ id: p.to, group: "Go to", label: p.label, icon: p.icon, words: p.words, run: () => navigate(p.to) })),
    { id: "add", group: "Do", label: "Add a site", icon: Plus, words: "new domain", run: () => navigate("/sites") },
    ...(site?.verifiedAt ? [{ id: "scan", group: "Do", label: `Check the DNS of ${site.domain}`, icon: RefreshCw, words: "scan run", run: () => { navigate("/dns"); void attempt(() => scanSite(site), "DNS check finished"); } }] : []),
    { id: "theme", group: "Do", label: "Switch light and dark", icon: Moon, words: "theme mode night", run: () => toggleTheme() },
    ...s.sites.map((x) => ({ id: x.id, group: "Sites", label: x.domain, note: x.verifiedAt ? "Verified" : "Not verified", icon: Globe, run: () => { selectSite(x.id); navigate(`/sites/${x.id}`); } })),
    ...(site?.scan?.results ?? []).map((r) => ({ id: `c${r.id}`, group: "DNS checks", label: r.title, note: r.summary, icon: Network, run: () => navigate(`/dns?check=${r.id}`) })),
    ...s.findings.map((f) => ({ id: f.id, group: "Findings", label: f.title, note: s.sample ? `Sample, ${f.file}` : f.file, icon: Bug, words: f.kind, run: () => navigate(`/findings?open=${f.id}`) })),
    ...s.servers.map((v) => ({ id: v.id, group: "Servers", label: v.name, note: s.sample ? "Sample" : v.system, icon: Server, run: () => navigate("/servers") })),
  ], [pages, s.sites, s.findings, s.servers, s.sample, site, navigate]);

  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = all.filter((h) => words.every((w) => `${h.label} ${h.note ?? ""} ${h.words ?? ""} ${h.group}`.toLowerCase().includes(w))).slice(0, words.length ? 30 : pages.length + 3 + s.sites.length);
  const chosen = Math.min(at, hits.length - 1);
  const pick = (h?: Hit) => {
    if (!h) return;
    setOpen(false);
    h.run();
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = (chosen + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % Math.max(hits.length, 1);
      setAt(next);
      document.getElementById(`hit-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(hits[chosen]);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content aria-describedby={undefined} className="pop fixed left-1/2 top-[12vh] z-50 flex max-h-[70vh] w-[calc(100vw-1.5rem)] max-w-xl -translate-x-1/2 flex-col overflow-hidden outline-none">
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <div className="relative border-b">
            <Search aria-hidden="true" className="absolute left-4 top-4 h-4 w-4 text-faint" />
            <input
              autoFocus value={text} onChange={(e) => { setText(e.target.value); setAt(0); }} onKeyDown={onKey} placeholder="Search or type what you want to do"
              role="combobox" aria-expanded="true" aria-controls="hits" aria-activedescendant={hits.length ? `hit-${chosen}` : undefined} aria-label="Search"
              className="h-12 w-full !rounded-none bg-transparent pl-11 pr-4 !shadow-none placeholder:text-faint"
            />
          </div>
          <ul id="hits" role="listbox" aria-label="Results" className="overflow-y-auto p-1.5">
            {hits.map((h, i) => (
              <li key={h.id} role="presentation">
                {h.group !== hits[i - 1]?.group && <p role="presentation" className="px-3 pb-1 pt-3 text-xs font-medium text-faint">{h.group}</p>}
                <div id={`hit-${i}`} role="option" aria-selected={i === chosen} onPointerMove={() => i !== at && setAt(i)} onClick={() => pick(h)} className={cx("flex cursor-pointer items-center gap-3 rounded px-3 py-2 text-sm", i === chosen && "bg-text/[0.07]")}>
                  <h.icon className="h-4 w-4 shrink-0 text-soft" />
                  <span className="shrink-0 font-medium">{h.label}</span>
                  {h.note && <span className="min-w-0 flex-1 truncate text-soft">{h.note}</span>}
                  {i === chosen && <CornerDownLeft className="ml-auto h-3.5 w-3.5 shrink-0 text-faint" />}
                </div>
              </li>
            ))}
            {!hits.length && <li className="px-3 py-10 text-center text-soft">Nothing matches "{text}".</li>}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
