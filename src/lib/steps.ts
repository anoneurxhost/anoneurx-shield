import { hostIn } from "./dns";
import { challengeName } from "./ownership";
import type { State } from "./store";
import type { Site } from "./types";

export interface Step { id: string; area: "Site" | "DNS" | "Code" | "Server"; urgent: boolean; title: string; text: string; to: string; sample: boolean }

/** What to do next, most urgent first. Real things come before samples. */
export const nextSteps = (s: State, site: Site | null): Step[] => {
  const steps: Step[] = [];
  if (site && !site.verifiedAt) steps.push({ id: "verify", area: "Site", urgent: true, title: `Prove ${site.domain} is yours`, text: `Add the ${hostIn(site.zone, challengeName(site.domain))} record to its DNS.`, to: `/sites/${site.id}`, sample: false });
  for (const r of site?.scan?.results ?? []) {
    if (r.verdict === "fail" || r.verdict === "warn") steps.push({ id: `dns-${r.id}`, area: "DNS", urgent: r.verdict === "fail", title: r.title, text: r.summary, to: `/dns?check=${r.id}`, sample: false });
  }
  for (const f of s.findings) {
    if (!f.approved) steps.push({ id: `code-${f.id}`, area: "Code", urgent: f.severity === "Critical" || f.severity === "High", title: f.title, text: `${f.severity}, ${f.file}`, to: `/findings?open=${f.id}`, sample: s.sample });
  }
  for (const v of s.servers) {
    for (const c of v.checks) if (!c.ok) steps.push({ id: `${v.id}-${c.id}`, area: "Server", urgent: false, title: `${c.name} on ${v.name}`, text: c.detail, to: "/servers", sample: s.sample });
  }
  return steps.sort((a, b) => Number(a.sample) - Number(b.sample) || Number(b.urgent) - Number(a.urgent));
};
