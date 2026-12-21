import type { CheckResult } from "./checks";

/** Shapes shared with the API. docs/API.md describes who sends what. Times are milliseconds since 1970. */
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
export type Severity = "Critical" | "High" | "Medium" | "Low";
export interface Finding {
  id: string;
  title: string;
  kind: string;
  severity: Severity;
  file: string;
  line: number;
  why: string;
  /** The code now and the proposed fix. Null while there is no fix yet. */
  before: string;
  after: string | null;
  checks: string[];
  approved: boolean;
  assignee: string | null;
  /** The pull request, once one is open. */
  pullRequest: string | null;
}
export interface Repo { id: string; name: string; status: "scanning" | "ready" | "failed"; scannedAt: number | null; error?: string }
export interface ServerCheck { id: string; name: string; ok: boolean; detail: string }
export interface ServerInfo { id: string; name: string; system: string; online: boolean; seenAt: number; checks: ServerCheck[]; bansToday: number }
export interface Hit { id: string; at: number; method: string; path: string; ip: string; blocked: string | null }
export interface Traffic {
  /** Blocked requests in each of the last 24 hours, oldest first. */
  blocked: number[];
  requests: number;
  /** Newest first. */
  recent: Hit[];
}
export type Env = "Production" | "Staging";
export interface LogEntry { id: string; at: number; who: string; what: string; why: string; sample?: boolean }
/** An account that may use the dashboard, or has asked to. */
export interface Member { id: string; name: string; email: string; allowed: boolean; admin: boolean; askedAt: number }
export interface Account { name: string; email: string }

/** Everything the dashboard shows. The API sends one of these first, then changes to it. */
export interface Snapshot {
  sites: Site[];
  /** "siteId|env|ruleId" -> on. Missing means the rule's default. */
  rules: Record<string, boolean>;
  repos: Repo[];
  findings: Finding[];
  servers: ServerInfo[];
  /** Null until a server reports traffic. */
  traffic: Traffic | null;
  people: string[];
  /** Admins decide who may use the dashboard. `members` is empty for everyone else. */
  me: { admin: boolean };
  members: Member[];
  log: LogEntry[];
}
