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

interface Session { token: string; user: Account }
const KEY = "aegis:session";
const STATE = "aegis:auth-state";
const listeners = new Set<() => void>();

/** When a JWT runs out, in milliseconds. A token we can't read is left for the API to judge. */
const expiry = (token: string) => {
  try {
    const { exp } = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof exp === "number" ? exp * 1000 : Infinity;
  } catch {
    return Infinity;
  }
};
const read = (): Session | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return typeof s?.token === "string" && s.user && expiry(s.token) > Date.now() ? s : null;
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

export const getToken = () => session?.token ?? null;
export const subscribeSession = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useSession = () => useSyncExternalStore(subscribeSession, () => session);
export const useSignOutNotice = () => useSyncExternalStore(subscribeSession, () => notice);
export const signOut = (why?: string) => set(null, why ?? null);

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
