/**
 * DNS lookups from the browser, over HTTPS. Two independent public resolvers are used so that one being
 * down, or remembering an old answer, doesn't decide the result.
 */
const RESOLVERS = [
  { name: "Cloudflare", url: "https://cloudflare-dns.com/dns-query" },
  { name: "Google", url: "https://dns.google/resolve" },
] as const;
type Resolver = (typeof RESOLVERS)[number];

export const TYPES = { A: 1, NS: 2, CNAME: 5, SOA: 6, MX: 15, TXT: 16, AAAA: 28, DNSKEY: 48, CAA: 257 } as const;
export type RecordType = keyof typeof TYPES;

interface Rr { name: string; type: number; TTL: number; data: string }
export interface Answer {
  /** The name has no records at all (NXDOMAIN). */
  missing: boolean;
  /** Values of the asked type, cleaned up. */
  values: string[];
  /** The resolver checked DNSSEC signatures and they were valid. */
  signed: boolean;
  /** Name and data of the zone's SOA record, when the answer carries one. */
  soa: { zone: string; data: string } | null;
}

export class DnsError extends Error {}

const clean = (name: string) => name.replace(/\.$/, "").toLowerCase();

/** `"part one" "part two"` -> `part onepart two`. Long TXT values arrive split up. */
export const joinTxt = (data: string) => {
  const parts = [...data.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\(.)/g, "$1"));
  return parts.length ? parts.join("") : data;
};

const ask = async (resolver: Resolver, name: string, type: RecordType): Promise<Answer> => {
  const url = `${resolver.url}?name=${encodeURIComponent(name)}&type=${type}`;
  const res = await fetch(url, { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(7000) });
  if (!res.ok) throw new DnsError(`${resolver.name} answered ${res.status}`);
  const body = (await res.json()) as { Status: number; AD?: boolean; Answer?: Rr[]; Authority?: Rr[] };
  // 0 = found, 3 = no such name. Anything else means the resolver could not find out.
  if (body.Status !== 0 && body.Status !== 3) throw new DnsError(`DNS error ${body.Status}`);
  const soa = [...(body.Answer ?? []), ...(body.Authority ?? [])].find((r) => r.type === TYPES.SOA);
  return {
    missing: body.Status === 3,
    values: (body.Answer ?? [])
      .filter((r) => r.type === TYPES[type])
      .map((r) => (type === "TXT" ? joinTxt(r.data) : type === "CAA" ? r.data : clean(r.data))),
    signed: Boolean(body.AD),
    soa: soa ? { zone: clean(soa.name), data: soa.data } : null,
  };
};

/** One answer, from the first resolver that gives one. */
export const lookup = async (name: string, type: RecordType): Promise<Answer> => {
  for (const resolver of RESOLVERS) {
    try {
      return await ask(resolver, name, type);
    } catch {
      /* try the next one */
    }
  }
  throw new DnsError("Couldn't reach a DNS service. Check your connection and try again.");
};

/** Every resolver's TXT values together: a new record can reach one before the other. */
export const lookupTxtEverywhere = async (name: string): Promise<{ values: string[]; soa: Answer["soa"] }> => {
  const results = await Promise.allSettled(RESOLVERS.map((r) => ask(r, name, "TXT")));
  const ok = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  if (!ok.length) throw new DnsError("Couldn't reach a DNS service. Check your connection and try again.");
  return { values: [...new Set(ok.flatMap((r) => r.values))], soa: ok.find((r) => r.soa)?.soa ?? null };
};

/** "https://www.Example.com/path" -> "example.com", or null when it isn't a public domain name. */
export const parseDomain = (input: string): string | null => {
  const text = input.trim();
  if (!text || /\s/.test(text)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `http://${text}`);
    const host = clean(url.hostname).replace(/^www\.(?=[^.]+\.)/, "");
    if (host.length > 253 || !host.includes(".") || /^[\d.]+$/.test(host) || host.includes("[")) return null;
    if (/\.(local|localhost|internal|test|example|invalid|home|lan)$/.test(host)) return null;
    return host.split(".").every((l) => /^(?!-)[a-z\d-]{1,63}(?<!-)$/.test(l)) ? host : null;
  } catch {
    return null;
  }
};

/** What to type in a DNS provider's "Host" box: the name without the zone. */
export const hostIn = (zone: string, name: string) =>
  name === zone ? "@" : name.endsWith(`.${zone}`) ? name.slice(0, -zone.length - 1) : name;

const PROVIDERS: [RegExp, string, string][] = [
  [/\.ns\.cloudflare\.com$/, "Cloudflare", "https://dash.cloudflare.com/"],
  [/spaceship\.net$/, "Spaceship", "https://www.spaceship.com/application/advanced-dns-application/"],
  [/registrar-servers\.com$/, "Namecheap", "https://ap.www.namecheap.com/domains/list/"],
  [/domaincontrol\.com$/, "GoDaddy", "https://dcc.godaddy.com/control/portfolio"],
  [/awsdns-/, "Amazon Route 53", "https://console.aws.amazon.com/route53/"],
  [/azure-dns\./, "Azure DNS", "https://portal.azure.com/"],
  [/googledomains\.com$/, "Google Cloud DNS or Squarespace", ""],
  [/digitalocean\.com$/, "DigitalOcean", "https://cloud.digitalocean.com/networking/domains"],
  [/vercel-dns\.com$/, "Vercel", "https://vercel.com/dashboard/domains"],
  [/dns-parking\.com$/, "Hostinger", "https://hpanel.hostinger.com/"],
  [/porkbun\.com$/, "Porkbun", "https://porkbun.com/account/domainsSpeedy"],
  [/wixdns\.net$/, "Wix", "https://manage.wix.com/account/domains"],
  [/gandi\.net$/, "Gandi", "https://admin.gandi.net/"],
  [/ovh\.(net|ca)$/, "OVHcloud", "https://www.ovh.com/manager/"],
];
export const providerOf = (nameservers: string[]) => {
  const hit = PROVIDERS.find(([test]) => nameservers.some((ns) => test.test(ns)));
  return hit ? { name: hit[1], url: hit[2] } : null;
};

/** Finds the zone a domain is managed in. Throws a readable error when the domain doesn't exist. */
export const findZone = async (domain: string) => {
  // An alias (CNAME) answers with the zone it points at, so walk up until a zone contains the domain.
  for (let name = domain; name.includes("."); name = name.slice(name.indexOf(".") + 1)) {
    const { missing, soa } = await lookup(name, "SOA");
    if (missing) break;
    if (soa?.zone.includes(".") && (domain === soa.zone || domain.endsWith(`.${soa.zone}`))) {
      const ns = await lookup(soa.zone, "NS");
      return { zone: soa.zone, nameservers: ns.values.sort() };
    }
  }
  throw new DnsError(`We couldn't find ${domain} in DNS. Check the spelling, or register it first.`);
};
