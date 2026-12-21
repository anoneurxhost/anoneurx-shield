import { AnimatePresence, motion } from "framer-motion";
import { centre, setTheme, useIsDark } from "@/lib/theme";

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

/** Sun and moon share one disc: a second circle slides over it to make the crescent. */
export const ThemeButton = () => {
  const dark = useIsDark();
  return (
    <button
      type="button"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      onClick={(e) => setTheme({ mode: dark ? "light" : "dark" }, centre(e.currentTarget))}
      className="grid h-10 w-10 place-items-center text-soft transition-colors hover:bg-edge/10 hover:text-text"
    >
      <motion.svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" initial={false} animate={{ rotate: dark ? -25 : 0 }} whileHover={{ rotate: dark ? -45 : 45 }} transition={{ type: "spring", stiffness: 200, damping: 14 }}>
        <mask id="moon">
          <rect width="24" height="24" fill="#fff" />
          <motion.circle r="7" fill="#000" initial={false} animate={{ cx: dark ? 16.5 : 30, cy: dark ? 8.5 : 0 }} transition={{ duration: 0.4 }} />
        </mask>
        <motion.circle cx="12" cy="12" fill="currentColor" mask="url(#moon)" initial={false} animate={{ r: dark ? 8 : 4.5 }} transition={{ duration: 0.4 }} />
        <AnimatePresence initial={false}>
          {!dark && RAYS.map((a, i) => (
            <motion.g key={a} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: i * 0.03 } }} exit={{ opacity: 0 }}>
              <line x1="12" y1="2" x2="12" y2="4.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" transform={`rotate(${a} 12 12)`} />
            </motion.g>
          ))}
        </AnimatePresence>
      </motion.svg>
    </button>
  );
};
