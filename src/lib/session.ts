/**
 * Signing in happens at auth.anoneurx.com (repo: anoneurx-auth). We send the visitor there with a one-time
 * `state`, and it sends the session back in the URL fragment:
 *
 *   #anx=<base64url(JSON { v, token, user, state, exp })>
 *
 * Keep the format in sync with src/lib/handBack.ts in the auth repo.
 */
import { useSyncExternalStore } from "react";
import type { Account } from "./types";

/** The API. Unset: there is no backend, and the dashboard runs as a preview that saves in this browser. */
export const API = ((import.meta.env.VITE_API_URL as string | undefined) ?? "").replace(/\/+$/, "");
export const LIVE = API !== "";
/** The published site is private. Without an API nobody can sign in, so only a copy on your own computer opens as a preview. */
export const PREVIEW = !LIVE && ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
const AUTH = ((import.meta.env.VITE_AUTH_URL as string | undefined) ?? "https://auth.anoneurx.com").replace(/\/+$/, "");

/** The accounts service, which renews sessions. Unset: a session lasts as long as its first token. */
const ACCOUNTS = ((import.meta.env.VITE_ACCOUNTS_URL as string | undefined) ?? "").replace(/\/+$/, "");
const ENDED = "Your session ended. Sign in again to carry on.";

interface Session { token: string; user: Account }
const KEY = "aegis:session";
const STATE = "aegis:auth-state";
const listeners = new Set<() => void>();

const claims = (token: string): { exp?: unknown; sub?: unknown } => {
  try {
    return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))) ?? {};
  } catch {
    return {};
  }
};
/** When a JWT runs out, in milliseconds. A token we can't read is left for the API to judge. */
const expiry = (token: string) => {
  const { exp } = claims(token);
  return typeof exp === "number" ? exp * 1000 : Infinity;
};
const read = (): Session | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return typeof s?.token === "string" && s.user && (ACCOUNTS || expiry(s.token) > Date.now()) ? s : null;
  } catch {
    return null;
  }
};
let session = LIVE ? read() : null;
/** Why the visitor was signed out, shown on the sign-in screen. */
let notice: string | null = null;

const set = (next: Session | null, why: string | null = null) => {
  session = next;
  notice = why;
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    /* works until the tab closes */
  }
  listeners.forEach((l) => l());
};
window.addEventListener("storage", (e) => {
  if (e.key !== KEY && e.key !== null) return;
  session = read();
  listeners.forEach((l) => l());
});

/** Whose session this is. Stays the same when the token is renewed. */
export const getOwner = () => (session ? String(claims(session.token).sub ?? session.token) : null);
/** True in the token's last 30 seconds, and after. */
export const isExpiring = () => !!session && expiry(session.token) - Date.now() < 30_000;
export const subscribeSession = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useSession = () => useSyncExternalStore(subscribeSession, () => session);
export const useSignOutNotice = () => useSyncExternalStore(subscribeSession, () => notice);
/** The session is over: forget it here. */
export const endSession = () => set(null, ENDED);
/** The visitor signs out: also ends the session at the accounts service, for every Anoneurx site in this browser. */
export const signOut = () => {
  set(null);
  if (ACCOUNTS) fetch(`${ACCOUNTS}/auth/logout`, { method: "POST", credentials: "include", keepalive: true }).catch(() => { /* signed out here either way */ });
};

/** Swaps `old` for a new token, using the cookie only the accounts service can read. Throws when it can't be reached. */
const renew = async (old: string) => {
  // Another tab may have renewed it, or signed out, while this one waited for its turn.
  const now = read();
  if (now?.token !== old) return set(now);
  const res = await fetch(`${ACCOUNTS}/auth/refresh`, { method: "POST", credentials: "include", signal: AbortSignal.timeout(15_000) });
  const reply = await res.json().catch(() => null);
  if (read()?.token !== old) return set(read());
  if (res.status === 401) return endSession();
  const data = reply?.data;
  if (!res.ok || typeof data?.token !== "string") throw new Error("not renewed");
  // Someone signed in to another account on another Anoneurx site. Don't switch accounts unasked.
  if (claims(data.token).sub !== claims(old).sub) return set(null, "You signed in to another account. Sign in again to use Aegis with it.");
  set({ token: data.token, user: { name: String(data.name ?? ""), email: String(data.email ?? "") } });
};

/**
 * The token to send, renewed first when it's about to run out or when the API refused it (`refused`).
 * Null when signed out. Throws when it has run out and can't be renewed right now.
 */
export const freshToken = async (refused?: string): Promise<string | null> => {
  const old = session?.token;
  if (!old) return null;
  if (!ACCOUNTS) {
    if (refused === old) endSession();
    return session?.token ?? null;
  }
  if (refused === old || isExpiring()) {
    try {
      // One tab at a time. The accounts service takes a token used twice for a stolen one.
      await navigator.locks.request("aegis:renew", () => renew(old));
    } catch (error) {
      if (refused === old || expiry(old) <= Date.now()) throw error;
    }
  }
  return session?.token ?? null;
};

export const signIn = (mode: "login" | "signup") => {
  const state = crypto.randomUUID();
  sessionStorage.setItem(STATE, state);
  const url = new URL(`${AUTH}/`);
  url.searchParams.set("mode", mode);
  url.searchParams.set("continue", window.location.origin + window.location.pathname);
  url.searchParams.set("state", state);
  window.location.assign(url);
};

/** Call once, before the app renders. */
export const receiveSession = () => {
  const match = window.location.hash.match(/^#anx=([A-Za-z0-9_-]+)$/);
  if (!match) return;
  // Take the token out of the address bar first, whatever happens next.
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  try {
    const bytes = Uint8Array.from(atob(match[1].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const s = JSON.parse(new TextDecoder().decode(bytes));
    const expected = sessionStorage.getItem(STATE);
    sessionStorage.removeItem(STATE);
    if (!LIVE || s.v !== 1 || !expected || s.state !== expected || !(s.exp > Date.now()) || typeof s.token !== "string" || !s.user) return;
    set({ token: s.token, user: { name: String(s.user.name ?? ""), email: String(s.user.email ?? "") } });
  } catch {
    /* not a session we can read: stay signed out */
  }
};
