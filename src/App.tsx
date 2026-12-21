import { lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { Shell } from "@/components/Shell";
import Overview from "@/pages/Overview";
import { SignIn } from "@/pages/SignIn";
import { LIVE, useSession } from "@/lib/session";
import { useTheme } from "@/lib/theme";

const Sites = lazy(() => import("@/pages/Sites"));
const SiteDetail = lazy(() => import("@/pages/SiteDetail"));
const Dns = lazy(() => import("@/pages/Dns"));
const Findings = lazy(() => import("@/pages/Findings"));
const Traffic = lazy(() => import("@/pages/Traffic"));
const Servers = lazy(() => import("@/pages/Servers"));
const Rules = lazy(() => import("@/pages/Rules"));
const Log = lazy(() => import("@/pages/Log"));
const Themes = lazy(() => import("@/pages/Themes"));
const Settings = lazy(() => import("@/pages/Settings"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const App = () => {
  const session = useSession();
  const { motion } = useTheme();
  return (
  <MotionConfig reducedMotion={motion ? "user" : "always"}>
    {LIVE && !session ? <SignIn /> : <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Overview />} />
          <Route path="/sites" element={<Sites />} />
          <Route path="/sites/:id" element={<SiteDetail />} />
          <Route path="/dns" element={<Dns />} />
          <Route path="/findings" element={<Findings />} />
          <Route path="/traffic" element={<Traffic />} />
          <Route path="/servers" element={<Servers />} />
          <Route path="/rules" element={<Rules />} />
          <Route path="/log" element={<Log />} />
          <Route path="/themes" element={<Themes />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>}
  </MotionConfig>
  );
};
export default App;
