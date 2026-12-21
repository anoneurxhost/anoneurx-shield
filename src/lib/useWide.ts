import { useSyncExternalStore } from "react";

const media = window.matchMedia("(min-width: 1280px)");
/** Room for a list with its details beside it. */
export const useWide = () =>
  useSyncExternalStore(
    (l) => {
      media.addEventListener("change", l);
      return () => media.removeEventListener("change", l);
    },
    () => media.matches,
  );
