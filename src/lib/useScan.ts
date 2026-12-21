import { useState } from "react";
import { scanShare, scanSite, useStore } from "./store";
import type { Site } from "./types";

/** Runs the DNS checks for a site. Also shows a check that another tab or device started. */
export const useScan = (site: Site | null) => {
  const done = useStore().scanning[site?.id ?? ""];
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    if (!site) return;
    setError(null);
    try {
      await scanSite(site);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The check stopped. Try again.");
    }
  };
  return { run, busy: done !== undefined, progress: scanShare(done ?? 0), error };
};
