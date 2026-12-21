/** Made-up data for the screens that need the Aegis agent. Always shown with <SampleNote />. */
export type Severity = "Critical" | "High" | "Medium" | "Low";
export interface Finding {
  id: string; title: string; kind: string; severity: Severity; file: string; line: number;
  why: string; before: string; after: string; checks: string[];
}
export const FINDINGS: Finding[] = [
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

export const RULES = [
  { id: "traversal", name: "Path traversal", text: "Requests that try to read files outside your app.", on: true },
  { id: "sqli", name: "Injection", text: "SQL, command and template code hidden in requests.", on: true },
  { id: "xss", name: "Script injection", text: "Scripts placed in forms and links.", on: true },
  { id: "bruteforce", name: "Brute-force logins", text: "Bans an address after repeated failed logins.", on: true },
  { id: "rate", name: "Rate limits", text: "Slows down visitors that send far too many requests.", on: false },
  { id: "patterns", name: "Suspicious access", text: "Unusual patterns, such as scanning for admin pages.", on: false },
];

/** Blocked requests for each of the last 24 hours, oldest first. */
export const BLOCKED = [12, 9, 7, 6, 8, 11, 14, 22, 31, 27, 24, 29, 96, 143, 88, 41, 33, 30, 27, 25, 21, 19, 16, 14];
export const REQUESTS = 48210;

export interface Hit { id: number; time: string; method: string; path: string; ip: string; blocked: string | null }
const PATHS: [string, string, string | null][] = [
  ["GET", "/", null], ["GET", "/products?page=2", null], ["GET", "/static/../../etc/passwd", "Path traversal"], ["POST", "/api/cart", null],
  ["GET", "/search?q=<script>", "Script injection"], ["GET", "/account", null], ["POST", "/login  ' OR 1=1", "Injection"], ["GET", "/api/orders", null],
  ["GET", "/pricing", null], ["GET", "/wp-admin", "Suspicious access"],
];
/** Uses address ranges reserved for documentation, so no real visitor is named. */
export const hit = (id: number): Hit => {
  const [method, path, blocked] = PATHS[(id * 7) % PATHS.length];
  return { id, method, path, blocked, ip: `${blocked ? "203.0.113" : "198.51.100"}.${(id * 37) % 250}`, time: new Date().toLocaleTimeString([], { hour12: false }) };
};

export const SERVERS = [
  { name: "web-01", place: "Frankfurt", checks: { Firewall: true, "SSH with keys only": true, "Modern TLS": true, "Security updates": true, "Open ports": true }, bans: 14 },
  { name: "web-02", place: "Frankfurt", checks: { Firewall: true, "SSH with keys only": true, "Modern TLS": true, "Security updates": false, "Open ports": true }, bans: 11 },
  { name: "db-01", place: "Helsinki", checks: { Firewall: true, "SSH with keys only": false, "Modern TLS": true, "Security updates": true, "Open ports": false }, bans: 3 },
];
export const SERVER_FIX: Record<string, string> = {
  "Security updates": "3 security updates are waiting.",
  "SSH with keys only": "Password logins are still allowed.",
  "Open ports": "Port 5432 is open to the internet.",
};
