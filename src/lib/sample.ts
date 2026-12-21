import type { Finding, Hit, ServerInfo, Traffic } from "./types";

/** Made-up data for the preview, used only when there is no API. Always shown with <SampleNote />. */
type Draft = Omit<Finding, "approved" | "assignee" | "pullRequest">;
export const FINDINGS: Draft[] = [
  {
    id: "f1", title: "SQL injection in the login handler", kind: "Injection", severity: "Critical", file: "auth/login.ts", line: 4,
    why: "The email goes straight into the query, so an attacker can sign in as anyone by typing SQL into the form.",
    before: "const user = await db.query(\n  `SELECT * FROM users WHERE email = '${email}'`\n);", after: "const user = await db.query(\n  \"SELECT * FROM users WHERE email = $1\", [email]\n);",
    checks: ["Tests passed", "Second scan is clean"],
  },
  {
    id: "f2", title: "Live API key in an example file", kind: "Leaked secret", severity: "High", file: "config/.env.example", line: 12,
    why: "Anyone who can read the repository can use this key. Removing it isn't enough: it must be replaced too.",
    before: "PAYMENTS_KEY=live_9f2c…", after: "PAYMENTS_KEY=your-key-here", checks: ["Second scan is clean"],
  },
  {
    id: "f3", title: "Comments are shown without escaping", kind: "Cross-site scripting", severity: "High", file: "web/Comment.tsx", line: 27,
    why: "A visitor can post a script that runs in other visitors' browsers and steals their session.",
    before: "<p dangerouslySetInnerHTML={{ __html: text }} />", after: "<p>{text}</p>", checks: ["Tests passed", "Second scan is clean"],
  },
  {
    id: "f4", title: "Sessions never expire", kind: "Broken sessions", severity: "Medium", file: "auth/session.ts", line: 18,
    why: "A stolen session keeps working for ever. A limit makes it useless after a day.",
    before: "cookie: { httpOnly: true }", after: "cookie: { httpOnly: true, maxAge: 86_400_000 }", checks: ["Tests passed"],
  },
  {
    id: "f5", title: "Outdated image library", kind: "Unsafe dependency", severity: "Low", file: "package.json", line: 31,
    why: "This version can crash on a crafted image. The next patch release fixes it.",
    before: "\"image-tools\": \"4.1.0\"", after: "\"image-tools\": \"4.1.3\"", checks: ["Tests passed", "Second scan is clean"],
  },
];
export const PEOPLE = ["Sam", "Priya", "Jonas"];

/** Requests that are there from the start. */
export const SEED = 40;
const PATHS: [string, string, string | null][] = [
  ["GET", "/", null], ["GET", "/products?page=2", null], ["GET", "/static/../../etc/passwd", "Path traversal"], ["POST", "/api/cart", null],
  ["GET", "/search?q=<script>", "Script injection"], ["GET", "/account", null], ["POST", "/login  ' OR 1=1", "Injection"], ["GET", "/api/orders", null],
  ["GET", "/pricing", null], ["GET", "/wp-admin", "Suspicious access"],
];
/** Uses address ranges reserved for documentation, so no real visitor is named. */
export const hit = (n: number, at = Date.now()): Hit => {
  const [method, path, blocked] = PATHS[(n * 7) % PATHS.length];
  return { id: `s${n}`, method, path, blocked, ip: `${blocked ? "203.0.113" : "198.51.100"}.${(n * 37) % 250}`, at };
};
export const sampleTraffic = (): Traffic => ({
  blocked: [12, 9, 7, 6, 8, 11, 14, 22, 31, 27, 24, 29, 96, 143, 88, 41, 33, 30, 27, 25, 21, 19, 16, 14],
  requests: 48210,
  recent: Array.from({ length: SEED }, (_, i) => hit(SEED - 1 - i, Date.now() - i * 2200)),
});

const FIX: Record<string, string> = { "Security updates": "3 security updates are waiting.", "SSH with keys only": "Password logins are still allowed.", "Open ports": "Port 5432 is open to the internet." };
const server = (name: string, failing: string[], bansToday: number): ServerInfo => ({
  id: name, name, system: "Ubuntu 24.04", online: true, seenAt: Date.now(), bansToday,
  checks: ["Firewall", "SSH with keys only", "Modern TLS", "Security updates", "Open ports"].map((c) => ({ id: c, name: c, ok: !failing.includes(c), detail: failing.includes(c) ? FIX[c] : "" })),
});
export const sampleServers = () => [server("web-01", [], 14), server("web-02", ["Security updates"], 11), server("db-01", ["SSH with keys only", "Open ports"], 3)];
