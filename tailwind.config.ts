import type { Config } from "tailwindcss";

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

/** Colours are CSS variables, set for light and dark in src/index.css. */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"), surface: v("surface"), raised: v("raised"), line: v("line"),
        text: v("text"), soft: v("soft"), faint: v("faint"), accent: v("accent"), "on-accent": v("on-accent"),
        good: v("good"), warn: v("warn"), bad: v("bad"), info: v("info"),
      },
      fontFamily: {
        sans: ['"Geist Variable"', "system-ui", "sans-serif"],
        mono: ['"Geist Mono Variable"', "ui-monospace", "monospace"],
      },
      borderRadius: { DEFAULT: "7px", lg: "11px" },
    },
  },
} satisfies Config;
