import { lookup } from "./dns";
import { checkOwnership } from "./ownership";

export type Verdict = "pass" | "warn" | "fail" | "skip";
export interface FixRecord { type: string; host: string; value: string }
export interface CheckResult {
  id: string;
  title: string;
  verdict: Verdict;
  /** What was found, in one sentence. */
  summary: string;
  /** Why it matters. */
  why: string;
  /** The record as it is now. */
  current?: string[];
  /** What to do. */
  fix?: string;
  record?: FixRecord;
}

interface Target { domain: string; zone: string; token: string; nameservers: string[] }
type Check = (t: Target, mx: string[]) => Promise<CheckResult>;

/** Mail hosts from MX values. "0 ." means the domain says it takes no mail. */
const mailHosts = (mx: string[]) => mx.map((v) => v.split(/\s+/)[1] ?? "").filter((h) => h && h !== ".");

const owner: Check = async ({ domain, token }) => {
  const base = { id: "owner", title: "Ownership record", why: "It proves the site is yours. Leave it in place so the proof stays valid." };
  const r = await checkOwnership(domain, token);
  return r.state === "verified"
    ? { ...base, verdict: "pass", summary: "Your Aegis record is in place." }
    : { ...base, verdict: "fail", summary: "Your Aegis record is gone or changed.", fix: "Add the record again from the site's page." };
};

const dnssec: Check = async ({ zone }) => {
  const [soa, keys] = await Promise.all([lookup(zone, "SOA"), lookup(zone, "DNSKEY")]);
  const base = { id: "dnssec", title: "DNSSEC", why: "Without signatures, someone who tampers with DNS answers can send your visitors to their server." };
  if (soa.signed) return { ...base, verdict: "pass", summary: "DNS answers are signed and the signatures are valid." };
  if (keys.values.length) {
    return { ...base, verdict: "warn", summary: "The zone is signed, but the domain isn't linked to it.", fix: "Copy the DS record from your DNS provider to your domain registrar." };
  }
  return { ...base, verdict: "warn", summary: "DNS answers aren't signed.", fix: "Turn on DNSSEC at your DNS provider, then add the DS record it gives you at your registrar." };
};

const caa: Check = async ({ zone }) => {
  const { values } = await lookup(zone, "CAA");
  const base = { id: "caa", title: "Certificate authorities (CAA)", why: "It limits who may issue an HTTPS certificate for your domain." };
  if (values.length) return { ...base, verdict: "pass", summary: "Only the authorities you list may issue certificates.", current: values };
  return {
    ...base, verdict: "warn", summary: "Any certificate authority may issue a certificate for your domain.",
    fix: "Add one record for each authority you use. This one allows Let's Encrypt. Allow your current authority too, or renewals will fail.",
    record: { type: "CAA", host: "@", value: '0 issue "letsencrypt.org"' },
  };
};

const SENDERS: [RegExp, string][] = [
  [/(^|\.)google(mail)?\.com$/, "include:_spf.google.com"],
  [/\.outlook\.com$/, "include:spf.protection.outlook.com"],
  [/\.zoho\.\w+$/, "include:zohomail.com"],
  [/\.messagingengine\.com$/, "include:spf.messagingengine.com"],
  [/\.protonmail\.ch$/, "include:_spf.protonmail.ch"],
];

const spf: Check = async ({ zone }, mx) => {
  const { values } = await lookup(zone, "TXT");
  const found = values.filter((v) => /^v=spf1(\s|$)/i.test(v));
  const base = { id: "spf", title: "Allowed senders (SPF)", why: "It lists who may send email as your domain. Other servers use it to spot fakes.", current: found };
  const hosts = mailHosts(mx);
  if (found.length > 1) return { ...base, verdict: "fail", summary: `There are ${found.length} SPF records, so mail servers ignore them all.`, fix: "Merge them into one record." };
  if (!found.length) {
    const known = SENDERS.find(([test]) => hosts.some((h) => test.test(h)))?.[1];
    const value = hosts.length ? `v=spf1 ${known ?? "mx"} ~all` : "v=spf1 -all";
    return {
      ...base, verdict: "fail", current: undefined, summary: "Nothing says who may send email as your domain.",
      fix: hosts.length ? "Add this record, plus any other service that sends email for you." : "Your domain doesn't receive email. If it doesn't send any either, this record blocks fakes.",
      record: { type: "TXT", host: "@", value },
    };
  }
  const rule = found[0].toLowerCase();
  if (/\s\+?all(\s|$)/.test(rule)) return { ...base, verdict: "fail", summary: "The record allows the whole internet to send as you.", fix: 'End the record with "~all" or "-all" instead.' };
  if (/\s[~-]all(\s|$)/.test(rule) || /\sredirect=/.test(rule)) return { ...base, verdict: "pass", summary: "Allowed senders are listed and others are rejected or marked." };
  return { ...base, verdict: "warn", summary: "The record doesn't say what to do with other senders.", fix: 'End the record with "~all" or "-all".' };
};

const dmarc: Check = async ({ zone }, mx) => {
  const { values } = await lookup(`_dmarc.${zone}`, "TXT");
  const found = values.filter((v) => /^v=dmarc1\s*(;|$)/i.test(v));
  const base = { id: "dmarc", title: "Fake email policy (DMARC)", why: "It tells mail servers what to do with email that pretends to come from you.", current: found };
  if (!found.length) {
    const sends = mailHosts(mx).length > 0;
    return {
      ...base, verdict: "fail", current: undefined, summary: "Mail servers aren't told to stop fake email from your domain.",
      fix: sends ? 'Start with "none", which changes nothing yet. When your own email passes, move to "quarantine", then "reject".' : "If your domain doesn't send email, this record rejects anything that claims to be from it.",
      record: { type: "TXT", host: "_dmarc", value: sends ? "v=DMARC1; p=none" : "v=DMARC1; p=reject" },
    };
  }
  if (found.length > 1) return { ...base, verdict: "fail", summary: "There is more than one DMARC record, so they are ignored.", fix: "Keep only one." };
  const policy = /;\s*p\s*=\s*(\w+)/i.exec(found[0])?.[1].toLowerCase();
  if (policy === "reject" || policy === "quarantine") return { ...base, verdict: "pass", summary: policy === "reject" ? "Fake email is rejected." : "Fake email goes to spam." };
  if (policy === "none") return { ...base, verdict: "warn", summary: "Fake email is only watched, not stopped.", fix: 'When your own email passes, change "p=none" to "p=quarantine".' };
  return { ...base, verdict: "fail", summary: "The record has no valid policy.", fix: 'Add "p=quarantine" to it.' };
};

const mtaSts: Check = async ({ zone }, mx) => {
  const base = { id: "mta-sts", title: "Encrypted mail delivery (MTA-STS)", why: "It makes other servers use encryption when they deliver email to you." };
  if (!mailHosts(mx).length) return { ...base, verdict: "skip", summary: "Your domain doesn't receive email, so this doesn't apply." };
  const found = (await lookup(`_mta-sts.${zone}`, "TXT")).values.filter((v) => /^v=stsv1/i.test(v));
  if (found.length === 1) return { ...base, verdict: "pass", summary: "Delivery to your mail servers must be encrypted.", current: found };
  return { ...base, verdict: "warn", summary: "Other servers may deliver email to you without encryption.", fix: "Ask your email provider how to turn on MTA-STS. It needs a small policy file as well as a DNS record." };
};

const dangling: Check = async ({ domain }) => {
  const base = { id: "dangling", title: "Abandoned addresses", why: "If your domain points at a service you no longer use, someone else can claim it and publish as you." };
  const names = [domain, `www.${domain}`];
  const broken: string[] = [];
  for (const name of names) {
    const [target] = (await lookup(name, "CNAME")).values;
    if (target && (await lookup(target, "A")).missing) broken.push(`${name} -> ${target}`);
  }
  return broken.length
    ? { ...base, verdict: "fail", summary: "An address points at something that no longer exists.", current: broken, fix: "Delete the record, or point it at a service you use." }
    : { ...base, verdict: "pass", summary: "Your main and www addresses don't point at anything missing." };
};

const nameservers: Check = async ({ zone }) => {
  const { values } = await lookup(zone, "NS");
  const base = { id: "ns", title: "Nameservers", why: "With a spare nameserver, your site stays reachable when one fails.", current: values };
  return values.length >= 2
    ? { ...base, verdict: "pass", summary: `${values.length} nameservers answer for your domain.` }
    : { ...base, verdict: "warn", summary: "Only one nameserver answers for your domain.", fix: "Add a second one at your DNS provider." };
};

const CHECKS = [owner, dmarc, spf, dangling, caa, dnssec, mtaSts, nameservers];
export const CHECK_COUNT = CHECKS.length;

/** Runs every check. Throws when DNS can't be reached, so a failed scan never looks like a clean one. */
export const scan = async (target: Target, onStep?: (done: number) => void): Promise<CheckResult[]> => {
  const mx = (await lookup(target.zone, "MX")).values;
  let done = 0;
  return Promise.all(
    CHECKS.map(async (check) => {
      const result = await check(target, mx);
      onStep?.(++done);
      return result;
    }),
  );
};

