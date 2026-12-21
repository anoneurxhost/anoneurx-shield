import { useSyncExternalStore } from "react";
import type { CheckResult } from "./checks";
import { newToken } from "./ownership";

/** Everything lives in this browser. There is no Aegis API yet. */
export interface Site {
  id: string;
  domain: string;
  /** Where its DNS is managed, e.g. example.com for app.example.com. */
  zone: string;
  nameservers: string[];
  token: string;
  addedAt: number;
  verifiedAt: number | null;
  scan: { at: number; results: CheckResult[] } | null;
}
export interface LogEntry { id: string; at: number; who: string; what: string; why: string; sample?: boolean }
export type Env = "Production" | "Staging";
export interface State {
  name: string;
  sites: Site[];
  active: string | null;
  /** Show sample data on the screens that need the Aegis agent. */
  sample: boolean;
  /** "siteId|env|ruleId" -> on. Missing means the rule's default. */
  rules: Record<string, boolean>;
  findings: Record<string, { approved?: boolean; assignee?: string }>;
  log: LogEntry[];
}

const KEY = "aegis:v1";
const EMPTY: State = { name: "", sites: [], active: null, sample: true, rules: {}, findings: {}, log: [] };

const read = (): State => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return saved && Array.isArray(saved.sites) ? { ...EMPTY, ...saved } : EMPTY;
  } catch {
    return EMPTY;
  }
};

let state = read();
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode or full storage: keep working until the tab closes */
  }
  listeners.forEach((l) => l());
};
window.addEventListener("storage", (e) => {
  if (e.key !== KEY && e.key !== null) return;
  state = read();
  listeners.forEach((l) => l());
});

export const useStore = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );

export const useSite = () => {
  const s = useStore();
  return s.sites.find((x) => x.id === s.active) ?? s.sites[0] ?? null;
};

const entry = (what: string, why: string, sample?: boolean): LogEntry => ({
  id: crypto.randomUUID(), at: Date.now(), who: state.name || "You", what, why, ...(sample && { sample }),
});
const logged = (e: LogEntry) => [e, ...state.log].slice(0, 500);
const patchSite = (id: string, patch: Partial<Site>) => state.sites.map((s) => (s.id === id ? { ...s, ...patch } : s));

export const addSite = (domain: string, zone: string, nameservers: string[]): Site => {
  const old = state.sites.find((s) => s.domain === domain);
  if (old) {
    set({ ...state, active: old.id });
    return old;
  }
  const site: Site = { id: crypto.randomUUID(), domain, zone, nameservers, token: newToken(), addedAt: Date.now(), verifiedAt: null, scan: null };
  set({ ...state, sites: [...state.sites, site], active: site.id, log: logged(entry(`Added ${domain}`, "Waiting for its DNS record")) });
  return site;
};
export const removeSite = (site: Site) => {
  const sites = state.sites.filter((s) => s.id !== site.id);
  const rules = Object.fromEntries(Object.entries(state.rules).filter(([k]) => !k.startsWith(`${site.id}|`)));
  set({ ...state, sites, rules, active: state.active === site.id ? (sites[0]?.id ?? null) : state.active, log: logged(entry(`Removed ${site.domain}`, "Removed from this dashboard")) });
};
/** The last check no longer found the ownership record. */
export const proofLost = (site: Site) => site.scan?.results.some((r) => r.id === "owner" && r.verdict === "fail") ?? false;
export const selectSite = (id: string) => set({ ...state, active: id });
export const markVerified = (site: Site) => {
  if (!state.sites.some((s) => s.id === site.id && !s.verifiedAt)) return;
  set({ ...state, sites: patchSite(site.id, { verifiedAt: Date.now() }), log: logged(entry(`Verified ${site.domain}`, "The DNS record matched")) });
};
export const saveScan = (site: Site, results: CheckResult[]) => {
  const open = results.filter((r) => r.verdict === "fail" || r.verdict === "warn").length;
  set({ ...state, sites: patchSite(site.id, { scan: { at: Date.now(), results } }), log: logged(entry(`Checked the DNS of ${site.domain}`, open ? `${open} to look at` : "Nothing to fix")) });
};

export const ruleKey = (siteId: string, env: Env, rule: string) => `${siteId}|${env}|${rule}`;
export const setRule = (site: Site, env: Env, rule: { id: string; name: string }, on: boolean) =>
  set({ ...state, rules: { ...state.rules, [ruleKey(site.id, env, rule.id)]: on }, log: logged(entry(`Turned ${on ? "on" : "off"} ${rule.name}`, `${site.domain}, ${env.toLowerCase()}`)) });

export const setApproved = (id: string, title: string, approved: boolean) =>
  set({ ...state, findings: { ...state.findings, [id]: { ...state.findings[id], approved } }, log: logged(entry(approved ? "Approved a fix" : "Took back an approval", title, true)) });
export const assignFinding = (id: string, title: string, assignee: string) =>
  set({ ...state, findings: { ...state.findings, [id]: { ...state.findings[id], assignee } }, log: logged(entry(assignee ? `Assigned a finding to ${assignee}` : "Unassigned a finding", title, true)) });

export const setName = (name: string) => set({ ...state, name });
export const setSample = (sample: boolean) => set({ ...state, sample });
export const eraseAll = () => set(EMPTY);
export const exportAll = () => JSON.stringify(state, null, 2);
