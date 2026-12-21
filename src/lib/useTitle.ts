import { useEffect } from "react";

export const useTitle = (title: string) =>
  useEffect(() => {
    document.title = `${title} · Aegis Shield`;
  }, [title]);
