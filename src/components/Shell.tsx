import { Suspense, useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronsUpDown, Globe, Lock, LogOut, Menu as MenuIcon, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, X } from "lucide-react";
import { LIVE, signOut, useSession } from "@/lib/session";
import { proofLost, selectSite, useSite, useStore } from "@/lib/store";
import { setLook, useLook } from "@/lib/theme";
import { cx, openPalette } from "@/lib/ui";
import { EnrollDialog } from "./Connect";
import { PAGES } from "./nav";
import { Palette } from "./Palette";
import { Shield } from "./Shield";
import { ThemeButton } from "./ThemeButton";
import { Toast } from "./Toast";

const itemClass = "flex w-full cursor-pointer select-none items-center gap-2.5 rounded px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-text/[0.07]";
const popClass = "pop z-50 min-w-[15rem] p-1.5";
const iconButton = "grid h-9 w-9 shrink-0 place-items-center text-soft transition-colors hover:bg-text/[0.06] hover:text-text";

const useCounts = (): Record<string, number> => {
  const { findings, members } = useStore();
  const site = useSite();
  return {
    "/dns": site?.scan?.results.filter((r) => r.verdict === "fail" || r.verdict === "warn").length ?? 0,
    "/findings": findings.filter((f) => !f.approved).length,
    "/access": members.filter((m) => !m.allowed).length,
  };
};

const SiteSwitch = ({ compact }: { compact: boolean }) => {
  const { sites } = useStore();
  const site = useSite();
  const navigate = useNavigate();
  const lost = !!site && proofLost(site);
  return (
    <Menu.Root>
      <Menu.Trigger aria-label={site ? `Site: ${site.domain}. Change site` : "Add a site"} title={compact ? (site?.domain ?? "Add a site") : undefined} className={cx("flex h-11 w-full items-center gap-2.5 border bg-surface text-left text-sm transition-colors hover:border-faint/60", compact ? "justify-center" : "px-2.5")}>
        <span className="relative grid h-6 w-6 shrink-0 place-items-center"><Globe className="ico ico-flip h-[18px] w-[18px] text-soft" />{site && <span className={cx("absolute bottom-0 right-0 h-2 w-2 rounded-full ring-2 ring-surface", lost ? "bg-[rgb(var(--tick-bad))]" : site.verifiedAt ? "bg-[rgb(var(--tick-good))]" : "bg-[rgb(var(--tick-warn))]")} />}</span>
        {!compact && (
          <>
            <span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-medium">{site?.domain ?? "Add a site"}</span>{site && <span className="block text-xs text-soft">{lost ? "Record missing" : site.verifiedAt ? "Verified" : "Not verified"}</span>}</span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-faint" />
          </>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="start" sideOffset={6} className={popClass}>
          {sites.map((s) => (
            <Menu.Item key={s.id} onSelect={() => selectSite(s.id)} className={itemClass}><span className="min-w-0 flex-1 truncate">{s.domain}</span>{s.id === site?.id && <Check className="h-4 w-4 text-accent" />}</Menu.Item>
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
  <motion.svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true" initial="rest" animate={open ? "open" : "rest"} whileHover="open">
    <circle cx="16" cy="16" r="16" className="fill-accent/15" />
    <clipPath id="person"><circle cx="16" cy="16" r="16" /></clipPath>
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
          <div className="px-2.5 pb-2.5 pt-1.5 text-sm"><p className="truncate font-medium">{session?.user.name || name || "You"}</p><p className="max-w-[15rem] truncate text-soft">{session ? session.user.email : "Preview, saved in this browser"}</p></div>
          <Menu.Separator className="mb-1.5 border-t" />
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
  if (!LIVE) return <span title="Saved in this browser only" className="rounded-[6px] bg-info/10 px-2 py-1 text-xs font-medium text-info">Preview</span>;
  const [dot, text] = { live: ["bg-[rgb(var(--tick-good))]", "Live"], connecting: ["animate-pulse bg-[rgb(var(--tick-warn))]", "Connecting"], offline: ["animate-pulse bg-[rgb(var(--tick-bad))]", "Reconnecting"], denied: ["bg-[rgb(var(--tick-bad))]", "No access"] }[link];
  return <span role="status" className="flex items-center gap-2 text-sm text-soft"><span className={cx("h-2 w-2 rounded-full", dot)} />{text}</span>;
};

const Brand = ({ compact }: { compact?: boolean }) => (
  <NavLink to="/" aria-label="Aegis Shield, overview" className={cx("flex h-10 items-center gap-2.5", compact ? "justify-center" : "px-1.5")}>
    <svg viewBox="0 0 32 32" className="ico ico-beat h-7 w-7 shrink-0" aria-hidden="true">
      <path d="M16 2.5 28.5 7v9.6c0 7.4-5.1 12.2-12.5 14.6C8.6 28.8 3.5 24 3.5 16.6V7z" className="fill-text" />
      <path d="m10.8 16.4 3.7 3.7 6.9-7.2" fill="none" className="stroke-bg" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    {!compact && <span className="whitespace-nowrap text-base font-semibold tracking-tight">Aegis Shield</span>}
  </NavLink>
);

const SideNav = ({ compact = false, id, onGo }: { compact?: boolean; id: string; onGo?: () => void }) => {
  const counts = useCounts();
  const { me } = useStore();
  const pages = PAGES.filter((p) => !p.admin || me.admin);
  return (
    <nav aria-label="Main" className="mt-3 flex-1 overflow-y-auto overflow-x-hidden p-1">
      {pages.map(({ to, label, icon: Icon, move, group }, i) => (
        <div key={to}>
          {group !== pages[i - 1]?.group && group && (compact ? <div className="mx-2 my-2.5 border-t" /> : <p className="px-2.5 pb-1.5 pt-5 text-xs font-medium text-faint">{group}</p>)}
          <NavLink to={to} end={to === "/"} onClick={onGo} title={compact ? label : undefined} aria-label={compact ? label : undefined} className={({ isActive }) => cx("relative mb-0.5 flex h-9 items-center gap-3 whitespace-nowrap text-sm font-medium transition-colors", compact ? "justify-center" : "px-2.5", isActive ? "text-text" : "text-soft hover:text-text")}>
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId={id} transition={{ type: "spring", stiffness: 500, damping: 40 }} className="absolute inset-0 rounded bg-text/[0.08]" />}
                <Icon aria-hidden="true" className={cx("ico relative h-[18px] w-[18px] shrink-0", move, isActive && "text-accent")} strokeWidth={1.9} />
                {!compact && <span className="relative flex-1">{label}</span>}
                {!!counts[to] && (compact ? <span className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full bg-accent" /> : <span className="relative text-xs tabular-nums text-soft">{counts[to]}</span>)}
              </>
            )}
          </NavLink>
        </div>
      ))}
    </nav>
  );
};

const Loading = ({ offline }: { offline: boolean }) => (
  <div role="status" className="flex flex-col items-center py-28 text-center">
    <Shield ok={false} busy className="h-20 w-20 text-accent" />
    <p className="mt-5 text-lg font-semibold">{offline ? "Can't reach Aegis" : "Loading your sites"}</p>
    {offline && <p className="mt-1 max-w-sm text-soft">We keep trying. Your protection doesn't depend on this page being open.</p>}
  </div>
);

export const Shell = () => {
  const { pathname } = useLocation();
  const { compact } = useLook();
  const { ready, link } = useStore();
  const [menu, setMenu] = useState(false);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    // Braces matter: scrollTo returns a promise in newer browsers, and an effect must not return one.
    main.current?.scrollTo(0, 0);
  }, [pathname]);
  const Fold = compact ? PanelLeftOpen : PanelLeftClose;
  return (
    <div className="flex h-[100dvh] w-full overflow-hidden">
      <a href="#main" className="sr-only z-50 bg-text px-4 py-2 text-bg focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <aside className={cx("hidden shrink-0 flex-col overflow-hidden border-r p-2.5 transition-[width] duration-300 ease-out lg:flex", compact ? "w-[66px]" : "w-60")}>
        <Brand compact={compact} />
        <div className="mt-2.5 px-1"><SiteSwitch compact={compact} /></div>
        <SideNav compact={compact} id="side" />
        <button type="button" aria-expanded={!compact} aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} title={compact ? "Expand sidebar" : undefined} onClick={() => setLook({ compact: !compact })} className={cx("mx-1 flex h-9 shrink-0 items-center gap-3 whitespace-nowrap text-sm font-medium text-soft transition-colors hover:bg-text/[0.06] hover:text-text", compact ? "justify-center" : "px-2.5")}>
          <Fold className="ico ico-slide h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />{!compact && "Collapse"}
        </button>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-5">
          <Dialog.Root open={menu} onOpenChange={setMenu}>
            <Dialog.Trigger aria-label="Open menu" className={cx(iconButton, "lg:hidden")}><MenuIcon className="ico ico-slide h-5 w-5" /></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
              <Dialog.Content aria-describedby={undefined} asChild>
                <motion.div initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r bg-bg p-2.5 outline-none">
                  <Dialog.Title className="sr-only">Menu</Dialog.Title>
                  <div className="flex items-center justify-between"><Brand /><Dialog.Close aria-label="Close menu" className={iconButton}><X className="ico ico-turn h-5 w-5" /></Dialog.Close></div>
                  <div className="mt-2.5 px-1"><SiteSwitch compact={false} /></div>
                  <SideNav id="drawer" onGo={() => setMenu(false)} />
                </motion.div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <button type="button" onClick={openPalette} aria-label="Search" className="field flex h-9 w-9 items-center gap-2.5 text-sm text-faint max-sm:justify-center sm:w-80 sm:px-3">
            <Search className="ico ico-beat h-4 w-4" /><span className="flex-1 text-left max-sm:hidden">Search or run a command</span><kbd className="rounded-[5px] border bg-bg px-1.5 font-sans text-xs max-sm:hidden">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-2"><span className="mr-1"><LinkStatus /></span><ThemeButton /><UserMenu /></div>
        </header>
        <main ref={main} id="main" tabIndex={-1} className="flex-1 overflow-y-auto px-3 pb-10 pt-5 !shadow-none outline-none sm:px-5">
          <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            {ready ? <Suspense fallback={null}><Outlet /></Suspense> : <Loading offline={link === "offline"} />}
          </motion.div>
        </main>
      </div>
      <Palette />
      <EnrollDialog />
      <Toast />
    </div>
  );
};
