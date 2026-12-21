import { useCallback, useState } from "react";
import { CHECK_COUNT, scan } from "./checks";
import { DnsError } from "./dns";
import { saveScan, type Site } from "./store";

/** Runs the DNS checks for a site and saves the result. */
export const useScan = (site: Site | null) => {
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async () => {
    if (!site) return;
    setDone(0);
    setError(null);
    try {
      saveScan(site, await scan(site, setDone));
    } catch (e) {
      setError(e instanceof DnsError ? e.message : "The check stopped. Try again.");
    } finally {
      setDone(null);
    }
  }, [site]);
  return { run, busy: done !== null, progress: done === null ? 0 : done / CHECK_COUNT, error };
};
