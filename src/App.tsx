import { lazy, Suspense } from "react";
import { MotionConfig } from "framer-motion";
import { Closed, NoAccess, SignIn } from "@/pages/Gate";
import { LIVE, PREVIEW, useSession } from "@/lib/session";
import { useStore } from "@/lib/store";

const Dashboard = lazy(() => import("./Dashboard"));

/**
 * Who sees what. These screens only decide what is shown: the API checks the account and its permission
 * on every request, and sends nothing to anyone who doesn't pass.
 */
const App = () => {
  const session = useSession();
  const { link } = useStore();
  return (
    <MotionConfig reducedMotion="user">
      {!LIVE && !PREVIEW ? <Closed />
        : LIVE && !session ? <SignIn />
        : link === "denied" ? <NoAccess />
        : <Suspense fallback={null}><Dashboard /></Suspense>}
    </MotionConfig>
  );
};
export default App;
