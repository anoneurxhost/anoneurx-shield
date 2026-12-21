import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/** One short message at a time, bottom right. Send one with toast() from lib/ui. */
export const Toast = () => {
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<number>();
  useEffect(() => {
    const show = (e: Event) => {
      setText((e as CustomEvent<string>).detail);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setText(null), 2200);
    };
    window.addEventListener("aegis:toast", show);
    return () => {
      window.removeEventListener("aegis:toast", show);
      window.clearTimeout(timer.current);
    };
  }, []);
  return (
    <div role="status" className="pointer-events-none fixed bottom-6 right-4 z-50 sm:right-8">
      <AnimatePresence>
        {text && (
          <motion.div initial={{ opacity: 0, y: 16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={{ type: "spring", stiffness: 420, damping: 30 }} className="pop flex items-center gap-3 px-4 py-3 text-sm font-medium">
            <span className="lit h-5 w-5 rounded-sm" aria-hidden="true" />
            {text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
