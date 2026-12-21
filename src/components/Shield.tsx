import { motion } from "framer-motion";

/** The Aegis shield. It draws itself, then its tick once `ok` is true. */
export const Shield = ({ ok, busy, className }: { ok: boolean; busy?: boolean; className?: string }) => (
  <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <motion.path
      key={busy ? "busy" : "still"}
      d="M32 7 54 15v17c0 13.5-9 22.5-22 27-13-4.5-22-13.5-22-27V15z"
      className="transition-[fill] duration-500"
      fill={ok ? "rgb(var(--good) / 0.14)" : "transparent"}
      initial={{ pathLength: 0 }}
      animate={busy ? { pathLength: [0.1, 0.9, 0.1], pathOffset: [0, 0.1, 1] } : { pathLength: 1 }}
      transition={busy ? { duration: 1.8, repeat: Infinity, ease: "easeInOut" } : { duration: 0.9, ease: "easeInOut" }}
    />
    {ok && <motion.path d="m22.5 33 6.5 6.5L42 26" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.4, delay: 0.5, ease: "easeOut" }} />}
  </svg>
);
