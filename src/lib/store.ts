/**
 * The dashboard's data. With an API (LIVE), the API owns it: it sends a full snapshot when the stream
 * opens and then every change, so all open tabs and devices stay in step. Without one, the preview keeps
 * the same data in this browser and fills the screens that need Aegis itself with samples.
 */
import { useSyncExternalStore } from "react";
import { call, openStream, type LinkState } from "./api";
import { CHECK_COUNT, scan } from "./checks";
import { findZone } from "./dns";
import { checkOwnership, newToken, type Ownership } from "./ownership";
import { ruleKey } from "./rules";
import { FINDINGS, hit, PEOPLE, sampleServers, sampleTraffic } from "./sample";
import { getOwner, LIVE, subscribeSession } from "./session";
import type { Env, Finding, Hit, LogEntry, Member, Repo, ServerInfo, Site, Snapshot, Traffic } from "./types";
import { toast } from "./ui";

export interface State extends Snapshot {
  /** Preview only: the name for the log. */
  name: string;
  active: string | null;
  /** Preview only: fill the screens with samples. */
  sample: boolean;
  /** False until the first snapshot arrives. */
  ready: boolean;
  link: LinkState;
  /** Denied, and access has been asked for. */
  asked: boolean;
  /** siteId -> checks finished, while a DNS check runs. */
  scanning: Record<string, number>;
}

const KEY = "aegis:v1";
const ACTIVE = "aegis:active";
const NOTHING: Snapshot = { sites: [], rules: {}, repos: [], findings: [], servers: [], traffic: null, people: [], me: { admin: false }, members: [], log: [] };
/** What the preview remembers about the sample findings. */
type Marks = Record<string, { approved?: boolean; assignee?: string }>;
let marks: Marks = {};

const withSamples = (s: State): State => ({
  ...s,
  findings: s.sample ? FINDINGS.map((f) => ({ ...f, approved: !!marks[f.id]?.approved, assignee: marks[f.id]?.assignee || null, pullRequest: null })) : [],
  servers: s.sample ? sampleServers() : [],
  traffic: s.sample ? (s.traffic ?? sampleTraffic()) : null,
  people: [s.name || "You", ...PEOPLE],
});
const readPreview = (): State => {
  let saved: Partial<State> & { findings?: unknown } = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    /* start fresh */
  }
  const { sites, rules, log, name, active, sample } = saved;
  marks = saved.findings && !Array.isArray(saved.findings) ? (saved.findings as Marks) : {};
  return withSamples({
    ...NOTHING, sites: Array.isArray(sites) ? sites : [], rules: rules ?? {}, log: Array.isArray(log) ? log : [],
    name: name ?? "", active: active ?? null, sample: sample ?? true, ready: true, link: "live", asked: false, scanning: {},
  });
};
const emptyLive = (): State => ({ ...NOTHING, name: "", active: localStorage.getItem(ACTIVE), sample: false, ready: false, link: "connecting", asked: false, scanning: {} });

let state: State = LIVE ? emptyLive() : readPreview();
const listeners = new Set<() => void>();
const publish = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};
/** Changes the preview's data and saves it. */
const save = (patch: Partial<State>) => {
  publish(withSamples({ ...state, ...patch }));
  const { sites, rules, log, name, active, sample } = state;
  try {
    localStorage.setItem(KEY, JSON.stringify({ sites, rules, log, name, active, sample, findings: marks }));
  } catch {
    /* private mode or full storage: keep working until the tab closes */
  }
};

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
/** The last check no longer found the ownership record. */
export const proofLost = (site: Site) => site.scan?.results.some((r) => r.id === "owner" && r.verdict === "fail") ?? false;

/* ------------------------------------------------------------- live data */

const put = <T extends { id: string }>(list: T[], item: T) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]);
const drop = <T extends { id: string }>(list: T[], id: string) => list.filter((x) => x.id !== id);
const RECENT = 50;

/** Applies one event from the stream. Unknown events are ignored, so the API can add new ones. */
const receive = (type: string, data: unknown) => {
  const s = state;
  const id = (data as { id: string })?.id;
  switch (type) {
    case "snapshot": return publish({ ...s, ...NOTHING, ...(data as Snapshot), ready: true, scanning: {} });
    case "site": return publish({ ...s, sites: put(s.sites, data as Site) });
    case "site.removed": return publish({ ...s, sites: drop(s.sites, id) });
    case "scan.progress": {
      const { siteId, done } = data as { siteId: string; done: number };
      return publish({ ...s, scanning: { ...s.scanning, [siteId]: done } });
    }
    case "rules": return publish({ ...s, rules: { ...s.rules, ...(data as Snapshot["rules"]) } });
    case "repo": return publish({ ...s, repos: put(s.repos, data as Repo) });
    case "repo.removed": return publish({ ...s, repos: drop(s.repos, id) });
    case "finding": return publish({ ...s, findings: put(s.findings, data as Finding) });
    case "finding.removed": return publish({ ...s, findings: drop(s.findings, id) });
    case "member": return publish({ ...s, members: put(s.members, data as Member) });
    case "member.removed": return publish({ ...s, members: drop(s.members, id) });
    case "server": return publish({ ...s, servers: put(s.servers, data as ServerInfo) });
    case "server.removed": return publish({ ...s, servers: drop(s.servers, id) });
    case "traffic": return publish({ ...s, traffic: { ...(data as Omit<Traffic, "recent">), recent: s.traffic?.recent ?? [] } });
    case "hit": return s.traffic ? publish({ ...s, traffic: { ...s.traffic, recent: [data as Hit, ...s.traffic.recent].slice(0, RECENT) } }) : undefined;
    case "log": return publish({ ...s, log: [data as LogEntry, ...s.log.filter((e) => e.id !== id)].slice(0, 500) });
  }
};

let close: (() => void) | null = null;
let streamOwner: string | null = null;
const follow = () => {
  // By account, not token: a renewed token must not empty the screen.
  const owner = getOwner();
  if (owner === streamOwner) return;
  close?.();
  close = null;
  streamOwner = owner;
  publish(emptyLive());
  if (owner) close = openStream(receive, (link, asked = state.asked) => {
    // Losing access also takes what was on screen away.
    if (link === "denied") publish({ ...emptyLive(), link, asked });
    else if (link !== state.link) publish({ ...state, link });
  });
};
if (LIVE) {
  subscribeSession(follow);
} else {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY || e.key === null) publish(readPreview());
  });
}
/** Call once the session is known. */
export const startLive = () => {
  if (LIVE) follow();
};

/* --------------------------------------------------------------- actions
   Each one asks the API when there is one. The API's events then update the
   screen, so an action never has to guess the result. */

const entry = (what: string, why: string, sample?: boolean): LogEntry => ({ id: crypto.randomUUID(), at: Date.now(), who: state.name || "You", what, why, ...(sample && { sample }) });
const logged = (e: LogEntry) => [e, ...state.log].slice(0, 500);
const patchSite = (id: string, patch: Partial<Site>) => state.sites.map((s) => (s.id === id ? { ...s, ...patch } : s));

export const selectSite = (id: string) => {
  if (!LIVE) return save({ active: id });
  try {
    localStorage.setItem(ACTIVE, id);
  } catch {
    /* only the choice of site isn't remembered */
  }
  publish({ ...state, active: id });
};

export const addSite = async (domain: string): Promise<Site> => {
  const known = state.sites.find((s) => s.domain === domain);
  if (known) {
    selectSite(known.id);
    return known;
  }
  if (LIVE) {
    const site = await call<Site>("POST", "/sites", { domain });
    receive("site", site);
    selectSite(site.id);
    return site;
  }
  const { zone, nameservers } = await findZone(domain);
  const site: Site = { id: crypto.randomUUID(), domain, zone, nameservers, token: newToken(), addedAt: Date.now(), verifiedAt: null, scan: null };
  save({ sites: [...state.sites, site], active: site.id, log: logged(entry(`Added ${domain}`, "Waiting for its DNS record")) });
  return site;
};

export const removeSite = async (site: Site) => {
  if (LIVE) {
    await call("DELETE", `/sites/${site.id}`);
    return receive("site.removed", { id: site.id });
  }
  const sites = drop(state.sites, site.id);
  const rules = Object.fromEntries(Object.entries(state.rules).filter(([k]) => !k.startsWith(`${site.id}|`)));
  save({ sites, rules, active: state.active === site.id ? (sites[0]?.id ?? null) : state.active, log: logged(entry(`Removed ${site.domain}`, "Removed from this dashboard")) });
};

export const verifySite = async (site: Site): Promise<Ownership> => {
  if (LIVE) return call<Ownership>("POST", `/sites/${site.id}/verify`);
  const result = await checkOwnership(site.domain, site.token);
  if (result.state === "verified" && state.sites.some((s) => s.id === site.id && !s.verifiedAt)) {
    save({ sites: patchSite(site.id, { verifiedAt: Date.now() }), log: logged(entry(`Verified ${site.domain}`, "The DNS record matched")) });
  }
  return result;
};

export const scanSite = async (site: Site) => {
  const progress = (done: number) => receive("scan.progress", { siteId: site.id, done });
  progress(0);
  try {
    if (LIVE) receive("site", await call<Site>("POST", `/sites/${site.id}/scan`));
    else {
      const results = await scan(site, progress);
      const open = results.filter((r) => r.verdict === "fail" || r.verdict === "warn").length;
      save({ sites: patchSite(site.id, { scan: { at: Date.now(), results } }), log: logged(entry(`Checked the DNS of ${site.domain}`, open ? `${open} to look at` : "Nothing to fix")) });
    }
  } finally {
    const scanning = { ...state.scanning };
    delete scanning[site.id];
    publish({ ...state, scanning });
  }
};
export const scanShare = (done: number) => done / CHECK_COUNT;

export const setRule = async (site: Site, env: Env, rule: { id: string; name: string }, on: boolean) => {
  const key = ruleKey(site.id, env, rule.id);
  if (!LIVE) return save({ rules: { ...state.rules, [key]: on }, log: logged(entry(`Turned ${on ? "on" : "off"} ${rule.name}`, `${site.domain}, ${env.toLowerCase()}`)) });
  // The switch moves at once, and back if the API refuses.
  receive("rules", { [key]: on });
  try {
    await call("PUT", `/sites/${site.id}/rules`, { env, rule: rule.id, on });
  } catch (e) {
    receive("rules", { [key]: !on });
    throw e;
  }
};

export const setApproved = async (f: Finding, approved: boolean) => {
  if (LIVE) return receive("finding", await call<Finding>("PUT", `/findings/${f.id}/approval`, { approved }));
  marks = { ...marks, [f.id]: { ...marks[f.id], approved } };
  save({ log: logged(entry(approved ? "Approved a fix" : "Took back an approval", f.title, true)) });
};
export const assignFinding = async (f: Finding, assignee: string) => {
  if (LIVE) return receive("finding", await call<Finding>("PUT", `/findings/${f.id}/assignee`, { assignee: assignee || null }));
  marks = { ...marks, [f.id]: { ...marks[f.id], assignee } };
  save({ log: logged(entry(assignee ? `Assigned a finding to ${assignee}` : "Unassigned a finding", f.title, true)) });
};

/** A one-time command that installs the agent and connects the server to this account. */
export const enrollServer = () => call<{ command: string; expiresAt: number }>("POST", "/servers/enroll");
export const removeServer = async (id: string) => {
  await call("DELETE", `/servers/${id}`);
  receive("server.removed", { id });
};
/** Where to choose the repositories Aegis may read. */
export const connectRepo = () => call<{ url: string }>("POST", "/repos/connect");
export const removeRepo = async (id: string) => {
  await call("DELETE", `/repos/${id}`);
  receive("repo.removed", { id });
};

/** Asks the admins for access. */
export const askAccess = async () => {
  await call("POST", "/access");
  publish({ ...state, asked: true });
};
export const setAccess = async (m: Member, allowed: boolean) => receive("member", await call<Member>("PUT", `/members/${m.id}`, { allowed }));

export const setName = (name: string) => save({ name });
export const setSample = (sample: boolean) => save({ sample, traffic: null });
/** Preview only: the next made-up request. */
export const nextSampleHit = (n: number) => receive("hit", hit(n));
export const eraseAll = async () => {
  if (LIVE) return void (await call("DELETE", "/data"));
  marks = {};
  save({ ...NOTHING, name: "", active: null, sample: true });
};
export const exportAll = () => {
  const { sites, rules, repos, findings, servers, log } = state;
  return JSON.stringify(state.sample ? { sites, rules, log } : { sites, rules, repos, findings, servers, log }, null, 2);
};

/** Runs an action and shows what went wrong, if anything. Returns whether it worked. */
export const attempt = async (action: () => Promise<unknown>, done?: string) => {
  try {
    await action();
    if (done) toast(done);
    return true;
  } catch (e) {
    toast(e instanceof Error ? e.message : "Something went wrong. Try again.");
    return false;
  }
};
