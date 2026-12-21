import { Suspense, useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  Activity, Bug, Check, ChevronsUpDown, Globe, LayoutDashboard, Lock, LogOut, Menu as MenuIcon, Network, Palette, PanelLeftClose, PanelLeftOpen, Plus, ScrollText, Server, Settings,
  SlidersHorizontal, X, type LucideIcon,
} from "lucide-react";
import { proofLost, selectSite, useSite, useStore } from "@/lib/store";
import { LIVE, signOut, useSession } from "@/lib/session";
import { setTheme, useTheme } from "@/lib/theme";
import { cx } from "@/lib/ui";
import { EnrollDialog } from "./Connect";
import { Shield } from "./Shield";
import { ThemeButton } from "./ThemeButton";
import { Toast } from "./Toast";

type Item = { to: string; label: string; icon: LucideIcon; move: string; badge?: number };

const useNav = (): Item[] => {
  const { sites, findings } = useStore();
  const site = useSite();
  const open = site?.scan?.results.filter((r) => r.verdict === "fail" || r.verdict === "warn").length;
  return [
    { to: "/", label: "Overview", icon: LayoutDashboard, move: "ico-beat" },
    { to: "/sites", label: "Sites", icon: Globe, move: "ico-flip", badge: sites.length },
    { to: "/dns", label: "DNS check", icon: Network, move: "ico-lift", badge: open },
    { to: "/findings", label: "Findings", icon: Bug, move: "ico-wiggle", badge: findings.filter((f) => !f.approved).length },
    { to: "/traffic", label: "Live traffic", icon: Activity, move: "ico-beat" },
    { to: "/servers", label: "Servers", icon: Server, move: "ico-lift" },
    { to: "/rules", label: "Rules", icon: SlidersHorizontal, move: "ico-slide" },
    { to: "/log", label: "Audit log", icon: ScrollText, move: "ico-lift" },
    { to: "/themes", label: "Themes", icon: Palette, move: "ico-turn" },
  ];
};

const itemClass = "flex w-full cursor-pointer select-none items-center gap-2.5 rounded px-3 py-2 text-sm outline-none data-[highlighted]:bg-edge/10";
const popClass = "pop z-50 min-w-[15rem] p-1.5";

const SiteSwitch = ({ compact }: { compact: boolean }) => {
  const { sites } = useStore();
  const site = useSite();
  const navigate = useNavigate();
  return (
    <Menu.Root>
      <Menu.Trigger aria-label={site ? `Site: ${site.domain}. Change site` : "Add a site"} className={cx("well flex h-12 w-full items-center gap-2.5 border text-left text-sm transition-colors hover:border-edge/30", compact ? "justify-center" : "px-3")}>
        <span className={cx("ico ico-flip grid h-7 w-7 shrink-0 place-items-center rounded-sm", site && proofLost(site) ? "bg-bad/15 text-bad" : site?.verifiedAt ? "bg-good/15 text-good" : "bg-edge/10 text-soft")}><Globe className="h-4 w-4" /></span>
        {!compact && (
          <>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-medium">{site?.domain ?? "No site yet"}</span>
              <span className="block text-xs text-soft">{site ? (proofLost(site) ? "Record missing" : site.verifiedAt ? "Verified" : "Not verified yet") : "Add your first one"}</span>
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-soft" />
          </>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="start" sideOffset={6} className={popClass}>
          {sites.map((s) => (
            <Menu.Item key={s.id} onSelect={() => selectSite(s.id)} className={itemClass}>
              <span className="min-w-0 flex-1 truncate">{s.domain}</span>
              {s.id === site?.id && <Check className="h-4 w-4 text-accent-text" />}
            </Menu.Item>
          ))}
          {sites.length > 0 && <Menu.Separator className="my-1.5 border-t" />}
          <Menu.Item onSelect={() => navigate("/sites")} className={itemClass}><Plus className="h-4 w-4 text-soft" /> Add a site</Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
};

/** A small person who looks up when you point at them, and smiles while the menu is open. */
const Person = ({ open }: { open: boolean }) => (
  <motion.svg viewBox="0 0 32 32" className="h-9 w-9" aria-hidden="true" initial="rest" animate={open ? "open" : "rest"} whileHover="open">
    <circle cx="16" cy="16" r="15" className="fill-accent/20 stroke-accent" strokeWidth="1.5" />
    <clipPath id="person"><circle cx="16" cy="16" r="14.2" /></clipPath>
    <g clipPath="url(#person)" className="fill-accent">
      <motion.path d="M5 32c0-7 5-10.5 11-10.5S27 25 27 32z" variants={{ rest: { y: 0 }, open: { y: 1 } }} />
      <motion.g variants={{ rest: { y: 0, rotate: 0 }, open: { y: -1.5, rotate: 6 } }} transition={{ type: "spring", stiffness: 300, damping: 12 }}>
        <circle cx="16" cy="13" r="6" />
        <motion.path d="M13.4 14.4q2.6 2.6 5.2 0" fill="none" className="stroke-on-accent" strokeWidth="1.4" strokeLinecap="round" variants={{ rest: { opacity: 0, pathLength: 0 }, open: { opacity: 1, pathLength: 1 } }} />
      </motion.g>
    </g>
  </motion.svg>
);

const UserMenu = () => {
  const { name } = useStore();
  const session = useSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <Menu.Root open={open} onOpenChange={setOpen}>
      <Menu.Trigger aria-label="Your menu" className="!rounded-full"><Person open={open} /></Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={8} className={popClass}>
          <div className="px-3 pb-2.5 pt-2">
            <p className="truncate font-medium">{session?.user.name || name || "You"}</p>
            <p className="max-w-[15rem] truncate text-sm text-soft">{session ? session.user.email : "Preview, saved in this browser"}</p>
          </div>
          <Menu.Separator className="mb-1.5 border-t" />
          <Menu.Item onSelect={() => navigate("/themes")} className={itemClass}><Palette className="h-4 w-4 text-soft" /> Themes</Menu.Item>
          <Menu.Item onSelect={() => navigate("/settings")} className={itemClass}><Settings className="h-4 w-4 text-soft" /> Settings</Menu.Item>
          <Menu.Item asChild><a href="https://anoneurx.com/en-us/privacy/aegis" className={itemClass}><Lock className="h-4 w-4 text-soft" /> Privacy</a></Menu.Item>
          {LIVE && <><Menu.Separator className="my-1.5 border-t" /><Menu.Item onSelect={() => signOut()} className={itemClass}><LogOut className="h-4 w-4 text-soft" /> Sign out</Menu.Item></>}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
};

/** Whether changes are arriving as they happen. */
const LinkStatus = () => {
  const { link } = useStore();
  if (!LIVE) return <span className="text-sm text-soft">Preview</span>;
  const [dot, text] = { live: ["bg-good", "Live"], connecting: ["bg-warn animate-pulse", "Connecting"], offline: ["bg-bad animate-pulse", "Reconnecting"] }[link];
  return <span role="status" className="flex items-center gap-2 text-sm text-soft"><span className={`h-2 w-2 rounded-full ${dot}`} />{text}</span>;
};

const Brand = ({ compact }: { compact?: boolean }) => (
  <NavLink to="/" aria-label="Aegis Shield, overview" className={cx("flex h-10 items-center gap-2.5", compact ? "justify-center" : "px-1")}>
    <svg viewBox="0 0 32 32" className="ico ico-beat h-8 w-8 shrink-0" aria-hidden="true">
      <path d="M16 3 28 7.3v9.2c0 7.3-4.9 12.3-12 14.7C8.9 28.8 4 23.8 4 16.5V7.3z" className="fill-accent" />
      <path d="m11 16.3 3.6 3.6 6.7-7" fill="none" className="stroke-on-accent" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    {!compact && <span className="text-[17px] font-semibold tracking-tight">Aegis Shield</span>}
  </NavLink>
);

const SideNav = ({ compact = false, id, onGo }: { compact?: boolean; id: string; onGo?: () => void }) => (
  <nav aria-label="Main" className="mt-4 flex-1 space-y-1 overflow-y-auto p-1">
    {useNav().map(({ to, label, icon: Icon, move, badge }) => (
      <NavLink key={to} to={to} end={to === "/"} onClick={onGo} title={compact ? label : undefined} aria-label={compact ? label : undefined} className={({ isActive }) => cx("relative flex items-center gap-3 py-row text-[15px] transition-colors", compact ? "justify-center" : "px-3", isActive ? "font-medium text-text" : "text-soft hover:text-text")}>
        {({ isActive }) => (
          <>
            {isActive && <motion.span layoutId={id} transition={{ type: "spring", stiffness: 420, damping: 36 }} className="lit-soft absolute inset-0 rounded" />}
            <Icon aria-hidden="true" className={cx("ico relative h-5 w-5 shrink-0", move, isActive && "text-accent-text")} strokeWidth={1.75} />
            {!compact && <span className="relative flex-1">{label}</span>}
            {!!badge && (compact
              ? <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent" />
              : <span className="relative grid h-6 min-w-6 place-items-center rounded-full bg-edge/10 px-1.5 text-xs font-medium tabular-nums text-text">{badge}</span>)}
          </>
        )}
      </NavLink>
    ))}
  </nav>
);

const Collapse = ({ compact }: { compact: boolean }) => {
  const Icon = compact ? PanelLeftOpen : PanelLeftClose;
  return (
    <button
      type="button" aria-expanded={!compact} aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} title={compact ? "Expand sidebar" : undefined}
      onClick={() => setTheme({ compact: !compact }, undefined, true)}
      className={cx("mx-1 mt-2 flex h-11 shrink-0 items-center gap-3 whitespace-nowrap text-[15px] text-soft transition-colors hover:bg-edge/10 hover:text-text", compact ? "justify-center" : "px-3")}
    >
      <Icon className="ico ico-slide h-5 w-5 shrink-0" strokeWidth={1.75} />
      {!compact && "Collapse"}
    </button>
  );
};

const Loading = ({ offline }: { offline: boolean }) => (
  <div role="status" className="flex flex-col items-center py-28 text-center">
    <Shield ok={false} busy className="h-20 w-20 text-accent-text" />
    <p className="mt-5 text-lg font-semibold">{offline ? "Can't reach Aegis" : "Loading your sites"}</p>
    {offline && <p className="mt-1 max-w-sm text-soft">We keep trying. Your protection doesn't depend on this page being open.</p>}
  </div>
);

export const Shell = () => {
  const { pathname } = useLocation();
  const { compact, grid } = useTheme();
  const { ready, link } = useStore();
  const [menu, setMenu] = useState(false);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    // Braces matter: scrollTo returns a promise in newer browsers, and an effect must not return one.
    main.current?.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="h-[100dvh]">
      <a href="#main" className="lit sr-only z-50 px-4 py-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <div className="window flex h-full w-full overflow-hidden !border-0">
        <aside className={cx("glass hidden shrink-0 flex-col overflow-hidden border-r p-3 transition-[width] duration-300 ease-out lg:flex", compact ? "w-[76px]" : "w-64")}>
          <Brand compact={compact} />
          <div className="mt-4 px-1"><SiteSwitch compact={compact} /></div>
          <SideNav compact={compact} id="side" />
          <Collapse compact={compact} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-16 shrink-0 items-center gap-2 px-4 sm:px-6">
            <Dialog.Root open={menu} onOpenChange={setMenu}>
              <Dialog.Trigger aria-label="Open menu" className="grid h-10 w-10 place-items-center text-soft hover:bg-edge/10 hover:text-text lg:hidden"><MenuIcon className="ico ico-slide h-5 w-5" /></Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
                <Dialog.Content aria-describedby={undefined} asChild>
                  <motion.div initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r bg-solid p-3 outline-none">
                    <Dialog.Title className="sr-only">Menu</Dialog.Title>
                    <div className="flex items-center justify-between"><Brand /><Dialog.Close aria-label="Close menu" className="grid h-10 w-10 place-items-center text-soft hover:bg-edge/10"><X className="ico ico-turn h-5 w-5" /></Dialog.Close></div>
                    <div className="mt-4 px-1"><SiteSwitch compact={false} /></div>
                    <SideNav id="drawer" onGo={() => setMenu(false)} />
                  </motion.div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <div className="ml-auto flex items-center gap-2"><span className="mr-2"><LinkStatus /></span><ThemeButton /><UserMenu /></div>
          </div>
          <main ref={main} id="main" tabIndex={-1} className={cx("flex-1 overflow-y-auto px-4 pb-10 outline-none sm:px-6", grid && "gridlines")}>
            <motion.div key={pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="pt-2">
              {ready ? <Suspense fallback={null}><Outlet /></Suspense> : <Loading offline={link === "offline"} />}
            </motion.div>
          </main>
        </div>
      </div>
      <EnrollDialog />
      <Toast />
    </div>
  );
};
