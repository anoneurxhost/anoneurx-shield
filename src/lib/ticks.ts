import type { CheckResult, Verdict } from "./checks";
import type { Finding, ServerInfo } from "./types";

/** One mark in a <Strip>. */
export interface Tick { state: Verdict; label: string }

export const dnsTicks = (results: CheckResult[]): Tick[] => results.map((r) => ({ state: r.verdict, label: r.title }));
const findingState = (f: Finding): Verdict => (f.approved ? "pass" : f.severity === "Critical" || f.severity === "High" ? "fail" : "warn");
export const codeTicks = (findings: Finding[]): Tick[] => findings.map((f) => ({ state: findingState(f), label: f.title }));
export const serverTicks = (servers: ServerInfo[]): Tick[] => servers.flatMap((s) => s.checks.map((c) => ({ state: c.ok ? "pass" : "warn", label: `${s.name}: ${c.name}` }) as Tick));
