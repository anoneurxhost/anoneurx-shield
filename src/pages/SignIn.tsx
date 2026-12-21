import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { Shield } from "@/components/Shield";
import { ThemeButton } from "@/components/ThemeButton";
import { Button } from "@/components/ui";
import { signIn, useSignOutNotice } from "@/lib/session";

export const SignIn = () => {
  const notice = useSignOutNotice();
  useEffect(() => {
    document.title = "Sign in · Aegis Shield";
  }, []);
  return (
    <div className="grid min-h-[100dvh] place-items-center p-4">
      <div className="fixed right-4 top-4"><ThemeButton /></div>
      <main className="window w-full max-w-md rounded-[calc(var(--radius)+6px)] px-6 py-12 text-center backdrop-blur-xl sm:px-10">
        <Shield ok={false} className="mx-auto h-24 w-24 text-accent-text" />
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Aegis Shield</h1>
        <p className="mx-auto mt-2 max-w-xs text-soft">Prove your sites are yours, check them, and manage their protection.</p>
        {notice && <p role="status" className="mt-5 rounded bg-warn/10 px-4 py-2.5 text-sm text-warn">{notice}</p>}
        <div className="mt-8 space-y-2.5">
          <Button kind="main" onClick={() => signIn("login")} className="h-11 w-full">Sign in <ArrowRight className="ico ico-slide h-4 w-4" /></Button>
          <Button onClick={() => signIn("signup")} className="h-11 w-full">Create an account</Button>
        </div>
        <p className="mt-6 text-sm text-soft">You sign in at auth.anoneurx.com and come straight back.</p>
      </main>
    </div>
  );
};
