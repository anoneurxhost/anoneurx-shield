import { API, endSession, freshToken, isExpiring } from "./session";

export class ApiError extends Error {}

/** One request to the Aegis API. Throws ApiError with a message that can be shown to the visitor. */
export const call = async <T,>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> => {
  const send = (token: string) =>
    fetch(`${API}/aegis${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body !== undefined && { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
  let res: Response | null = null;
  try {
    let token = await freshToken();
    if (token) res = await send(token);
    if (token && res?.status === 401) {
      token = await freshToken(token);
      if (token) res = await send(token);
    }
  } catch {
    throw new ApiError("We couldn't reach Aegis. Check your connection and try again.");
  }
  const reply = await res?.json().catch(() => null);
  if (!res || res.status === 401) {
    if (res) endSession();
    throw new ApiError("Your session ended.");
  }
  if (!res.ok) throw new ApiError(reply?.message || "Something went wrong. Try again.");
  return (reply?.data ?? null) as T;
};

/** "denied": signed in, but nobody has given this account access yet. */
export type LinkState = "connecting" | "live" | "offline" | "denied";
const SILENCE = 60_000;

/**
 * Keeps one server-sent-event stream open and reconnects when it drops. It uses fetch rather than
 * EventSource, which can't send the Authorization header. Returns a function that closes it.
 */
export const openStream = (onEvent: (type: string, data: unknown) => void, onState: (s: LinkState, asked?: boolean) => void) => {
  let closed = false;
  let tries = 0;
  let denied = false;
  let live = false;
  /** The token the API refused last time, if it did. */
  let refused: string | undefined;
  let abort = new AbortController();
  let wake: (() => void) | null = null;

  const listen = async () => {
    abort = new AbortController();
    live = false;
    // The API sends something at least every 25 seconds. Longer silence means the line is dead.
    let watchdog = 0;
    const feed = () => {
      window.clearTimeout(watchdog);
      watchdog = window.setTimeout(() => abort.abort(), SILENCE);
    };
    feed();
    try {
      const token = await freshToken(refused);
      if (!token || closed) return;
      const res = await fetch(`${API}/aegis/events`, { headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" }, signal: abort.signal });
      if (res.status === 401) {
        // Refused again straight after renewing: a new token won't help.
        if (refused) return endSession();
        refused = token;
        return;
      }
      refused = undefined;
      denied = res.status === 403;
      if (denied) {
        const reply = await res.json().catch(() => null);
        return onState("denied", reply?.asked === true);
      }
      if (!res.ok || !res.body) return;
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) return;
        feed();
        buffer += value.replace(/\r\n?/g, "\n");
        for (let end = buffer.indexOf("\n\n"); end >= 0; end = buffer.indexOf("\n\n")) {
          const block = buffer.slice(0, end).split("\n");
          buffer = buffer.slice(end + 2);
          const type = block.find((l) => l.startsWith("event:"))?.slice(6).trim();
          const data = block.filter((l) => l.startsWith("data:")).map((l) => l.slice(5).replace(/^ /, "")).join("\n");
          if (!type || !data) continue;
          onEvent(type, JSON.parse(data));
          tries = 0;
          live = true;
          onState("live");
        }
      }
    } catch {
      /* dropped: the loop below reconnects */
    } finally {
      window.clearTimeout(watchdog);
      abort.abort();
    }
  };

  const loop = async () => {
    while (!closed) {
      await listen();
      if (closed) return;
      // The API closes the stream when its token runs out. Carry on with a new one, without looking offline.
      if (live && isExpiring()) continue;
      // While denied, keep asking: the dashboard then opens by itself once an admin says yes.
      if (!denied) onState("offline");
      const wait = (denied ? 20_000 : Math.min(1000 * 2 ** tries++, 30_000)) * (0.7 + Math.random() * 0.6);
      await new Promise<void>((done) => {
        const timer = window.setTimeout(done, wait);
        wake = () => {
          window.clearTimeout(timer);
          done();
        };
      });
      wake = null;
    }
  };
  /** Back online, or the tab is looked at again: don't sit out the wait. */
  const hurry = () => {
    if (!document.hidden && navigator.onLine) wake?.();
  };
  window.addEventListener("online", hurry);
  document.addEventListener("visibilitychange", hurry);
  onState("connecting");
  void loop();
  return () => {
    closed = true;
    abort.abort();
    wake?.();
    window.removeEventListener("online", hurry);
    document.removeEventListener("visibilitychange", hurry);
  };
};
