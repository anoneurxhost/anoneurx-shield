import { Activity, Bug, Globe, LayoutDashboard, Network, ScrollText, Server, Settings, SlidersHorizontal, type LucideIcon } from "lucide-react";

export interface Page { to: string; label: string; icon: LucideIcon; move: string; group: "" | "Watch" | "Manage"; words?: string }
/** `move` is how the icon reacts when pointed at (src/index.css). `words` helps the search find the page. */
export const PAGES: Page[] = [
  { to: "/", label: "Overview", icon: LayoutDashboard, move: "ico-beat", group: "", words: "home start" },
  { to: "/dns", label: "DNS", icon: Network, move: "ico-lift", group: "Watch", words: "check spf dmarc records email" },
  { to: "/findings", label: "Code", icon: Bug, move: "ico-wiggle", group: "Watch", words: "findings bugs repository vulnerabilities" },
  { to: "/traffic", label: "Traffic", icon: Activity, move: "ico-beat", group: "Watch", words: "live requests attacks blocked" },
  { to: "/servers", label: "Servers", icon: Server, move: "ico-lift", group: "Watch", words: "agent hardening bans" },
  { to: "/sites", label: "Sites", icon: Globe, move: "ico-flip", group: "Manage", words: "domains verify" },
  { to: "/rules", label: "Rules", icon: SlidersHorizontal, move: "ico-slide", group: "Manage", words: "block protection" },
  { to: "/log", label: "Audit log", icon: ScrollText, move: "ico-lift", group: "Manage", words: "history activity" },
  { to: "/settings", label: "Settings", icon: Settings, move: "ico-turn", group: "Manage", words: "account name data appearance" },
];
