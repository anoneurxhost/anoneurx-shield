import { useState, type ReactNode } from "react";
import { ArrowRight, Check, Lock } from "lucide-react";
import { Shield } from "@/components/Shield";
import { ThemeButton } from "@/components/ThemeButton";
import { Toast } from "@/components/Toast";
import { Button } from "@/components/ui";
import { signIn, signOut, useSession, useSignOutNotice } from "@/lib/session";
import { askAccess, attempt, useStore } from "@/lib/store";
import { buttonClass, cx, EARLY_ACCESS } from "@/lib/ui";
import { useTitle } from "@/lib/useTitle";

const wide = "!h-10 w-full";

const Frame = ({ page, title, busy, children }: { page: string; title: string; busy?: boolean; children: ReactNode }) => {
  useTitle(page);
  return (
    <div className="grid min-h-[100dvh] place-items-center p-4">
      <div className="fixed right-4 top-4"><ThemeButton /></div>
      <main className="panel w-full max-w-[26rem] px-6 py-11 text-center sm:px-10">
        <Shield ok={false} busy={busy} className={cx("mx-auto h-20 w-20", busy ? "text-accent" : "text-text")} />
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">{title}</h1>
        {children}
      </main>
      <Toast />
    </div>
  );
};
const Private = () => <p className="mt-6 flex items-center justify-center gap-2 text-sm text-soft"><Lock className="h-3.5 w-3.5" /> Private. Approved accounts only.</p>;

export const SignIn = () => {
  const notice = useSignOutNotice();
  return (
    <Frame page="Sign in" title="Sign in to Aegis Shield">
      <p className="mt-2 text-soft">Use your Anoneurx account.</p>
      {notice && <p role="status" className="mt-5 rounded bg-warn/10 px-4 py-2.5 text-sm text-warn">{notice}</p>}
      <div className="mt-7 space-y-2.5">
        <Button kind="main" onClick={() => signIn("login")} className={wide}>Sign in <ArrowRight className="ico ico-slide h-4 w-4" /></Button>
        <Button onClick={() => signIn("signup")} className={wide}>Create an account</Button>
      </div>
      <Private />
    </Frame>
  );
};

/** Signed in, but an admin hasn't given this account access. */
export const NoAccess = () => {
  const session = useSession();
  const { asked } = useStore();
  const [busy, setBusy] = useState(false);
  const ask = async () => {
    setBusy(true);
    await attempt(askAccess);
    setBusy(false);
  };
  return (
    <Frame page="No access yet" title={asked ? "Waiting for approval" : "You need permission"} busy={asked}>
      <p className="mt-2 text-soft">{asked ? "An admin has your request. This page opens by itself once they approve it." : "This dashboard is private. Ask an admin to let you in."}</p>
      <p className="mt-5 truncate rounded border bg-bg px-4 py-2.5 text-sm">{session?.user.email}</p>
      <div className="mt-5 space-y-2.5">
        {asked ? <p role="status" className="flex h-10 items-center justify-center gap-2 text-sm font-medium text-good"><Check className="h-4 w-4" /> Request sent</p> : <Button kind="main" onClick={ask} disabled={busy} className={wide}>Request access</Button>}
        <Button onClick={() => signOut()} className={wide}>Use another account</Button>
      </div>
    </Frame>
  );
};

/** The published site while there is no API: nobody can sign in, so nobody gets in. */
export const Closed = () => (
  <Frame page="Private" title="Aegis Shield is private">
    <p className="mt-2 text-soft">Sign-in isn't open yet. Early access teams get in first.</p>
    <div className="mt-7 space-y-2.5">
      <a href={EARLY_ACCESS} className={buttonClass("main", wide)}>Request early access <ArrowRight className="ico ico-slide h-4 w-4" /></a>
      <a href="https://aegis.anoneurx.com" className={buttonClass("plain", wide)}>About Aegis</a>
    </div>
    <Private />
  </Frame>
);
