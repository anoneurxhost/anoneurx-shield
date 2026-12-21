import type { Config } from "tailwindcss";

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

/** Colours, radius and spacing are CSS variables: src/index.css sets the modes, src/lib/theme.ts the visitor's choices. */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        text: v("text"), soft: v("soft"), faint: v("faint"), edge: v("edge"), solid: v("solid"),
        accent: v("accent"), "on-accent": v("on-accent"), "accent-text": v("accent-text"),
        good: v("good"), warn: v("warn"), bad: v("bad"), info: v("info"),
      },
      fontFamily: { sans: ["var(--font)"], mono: ['"JetBrains Mono Variable"', "ui-monospace", "monospace"] },
      borderRadius: { sm: "calc(var(--radius) * 0.5)", DEFAULT: "calc(var(--radius) * 0.75)", lg: "var(--radius)" },
      spacing: { card: "var(--card)", row: "var(--row)", gap: "var(--gap)" },
    },
  },
} satisfies Config;
