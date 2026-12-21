import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Check, RotateCcw } from "lucide-react";
import { Button, Card, PageHead, Segments, Select, Slider, Switch, VerdictTag } from "@/components/ui";
import { Shield } from "@/components/Shield";
import { ACCENTS, centre, DEFAULT_THEME, DENSITIES, FONTS, RADII, setTheme, useTheme, type Accent, type Theme } from "@/lib/theme";
import { cx } from "@/lib/ui";

const MODES = { Auto: "auto", Light: "light", Dark: "dark" } as const;
const names = Object.keys(MODES) as (keyof typeof MODES)[];

const Field = ({ title, children }: { title: string; children: ReactNode }) => (
  <div><h2 className="mb-2 font-medium">{title}</h2>{children}</div>
);
const TOGGLES: [keyof Theme & ("motion" | "focus" | "grid" | "compact"), string, string][] = [
  ["motion", "Smooth animations", "Fluid movement for menus, icons and pages."],
  ["focus", "Bold focus rings", "A thicker outline around what the keyboard has selected."],
  ["grid", "Show grid lines", "A fine grid behind every page."],
  ["compact", "Compact sidebar", "Icons only, for more room."],
];

const Themes = () => {
  const theme = useTheme();
  return (
    <>
      <PageHead title="Themes" text="Customize the look of your dashboard." />
      <div className="grid gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]">
        <div className="space-y-7">
          <Segments label="Mode" options={names} value={names.find((n) => MODES[n] === theme.mode)!} onChange={(n, el) => setTheme({ mode: MODES[n] }, centre(el))} />
          <Field title="Accent color">
            <div role="radiogroup" aria-label="Accent color" className="flex flex-wrap gap-x-2 gap-y-3 pl-1">
              {(Object.keys(ACCENTS) as Accent[]).map((a) => {
                const on = a === theme.accent;
                const [fill, ink] = ACCENTS[a];
                return (
                  <motion.button
                    key={a} type="button" role="radio" aria-checked={on} aria-label={a} title={a} onClick={() => setTheme({ accent: a })}
                    whileHover={{ y: -3 }} whileTap={{ scale: 0.88 }} animate={{ scale: on ? 1.12 : 1 }}
                    className="grid h-9 w-9 place-items-center !rounded-full"
                    style={{ background: `radial-gradient(circle at 35% 28%, rgb(255 255 255 / 0.55), transparent 45%), ${fill}`, boxShadow: on ? `0 0 0 3px rgb(var(--solid)), 0 0 0 5px ${fill}, 0 0 22px ${fill}` : `inset 0 0 0 3px rgb(0 0 0 / 0.18), 0 0 10px -2px ${fill}` }}
                  >
                    {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}><Check className="h-4 w-4" strokeWidth={3} style={{ color: ink }} /></motion.span>}
                  </motion.button>
                );
              })}
            </div>
            <p className="mt-3 text-sm text-soft">{theme.accent}</p>
          </Field>
          <Field title="Density"><Slider label="Density" options={DENSITIES} value={theme.density} onChange={(density) => setTheme({ density })} /></Field>
          <Field title="Font">
            <Select label="Font" value={theme.font} onChange={(font) => setTheme({ font: font as Theme["font"] })} className="w-full">
              {Object.keys(FONTS).map((f) => <option key={f}>{f}</option>)}
            </Select>
          </Field>
          <Field title="Corner radius"><Slider label="Corner radius" options={RADII} value={theme.radius} onChange={(radius) => setTheme({ radius })} /></Field>
          <ul className="space-y-4">
            {TOGGLES.map(([key, title, text]) => (
              <li key={key} className={cx("flex items-center gap-4", key === "compact" && "max-lg:hidden")}>
                <Switch label={title} on={theme[key]} onChange={(on) => setTheme({ [key]: on })} />
                <div className="leading-snug"><p className="font-medium">{title}</p><p className="text-sm text-soft">{text}</p></div>
              </li>
            ))}
          </ul>
          <Button kind="quiet" onClick={() => setTheme(DEFAULT_THEME)} className="-ml-4"><RotateCcw className="ico ico-turn h-4 w-4" /> Reset to default</Button>
        </div>

        <div aria-hidden="true" className="well pointer-events-none hidden select-none self-start rounded-lg border p-card xl:block">
          <div className="mb-gap flex items-center justify-between gap-4">
            <div className="flex items-center gap-3"><Shield ok className="h-11 w-11 text-good" /><div className="leading-tight"><p className="font-semibold">yourdomain.com</p><p className="text-sm text-soft">Verified</p></div></div>
            <span className="lit rounded px-4 py-2 text-sm font-medium">Check again</span>
          </div>
          <div className="grid grid-cols-2 gap-gap">
            {([["Allowed senders", "pass"], ["Fake email policy", "warn"], ["DNSSEC", "pass"], ["Abandoned addresses", "pass"]] as const).map(([t, v]) => (
              <Card key={t} className="flex flex-col items-start gap-3 p-card"><VerdictTag verdict={v} /><p className="font-medium">{t}</p></Card>
            ))}
          </div>
          <Card className="mt-gap divide-y">
            {["Path traversal", "Injection", "Rate limits"].map((r, i) => (
              <div key={r} className="flex items-center justify-between px-card py-row"><span>{r}</span><span className={cx("flex h-5 w-9 items-center rounded-full p-0.5", i < 2 ? "lit justify-end" : "bg-faint/45")}><span className="h-4 w-4 rounded-full bg-white" /></span></div>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
};
export default Themes;
