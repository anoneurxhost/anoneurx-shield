import type { Env } from "./types";

/** The API and the server agent know these ids. */
export const RULES = [
  { id: "traversal", name: "Path traversal", text: "Requests that try to read files outside your app.", on: true },
  { id: "sqli", name: "Injection", text: "SQL, command and template code hidden in requests.", on: true },
  { id: "xss", name: "Script injection", text: "Scripts placed in forms and links.", on: true },
  { id: "bruteforce", name: "Brute-force logins", text: "Bans an address after repeated failed logins.", on: true },
  { id: "rate", name: "Rate limits", text: "Slows down visitors that send far too many requests.", on: false },
  { id: "patterns", name: "Suspicious access", text: "Unusual patterns, such as scanning for admin pages.", on: false },
];
export const ruleKey = (siteId: string, env: Env, rule: string) => `${siteId}|${env}|${rule}`;
