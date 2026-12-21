import { Component, type ReactNode } from "react";
import { buttonClass } from "@/lib/ui";

/** Shown instead of a blank page when something breaks while drawing the screen. */
export class ErrorScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="grid min-h-[100dvh] place-items-center p-6 text-center">
        <div>
          <h1 className="text-2xl font-semibold">Something broke on this page</h1>
          <p className="mt-2 text-soft">Your sites and settings are safe. Reload to carry on.</p>
          <button type="button" onClick={() => window.location.assign("/")} className={buttonClass("main", "mt-6")}>Reload</button>
        </div>
      </main>
    );
  }
}
