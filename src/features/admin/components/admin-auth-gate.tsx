import Link from "next/link";
import { LogOut, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/brand/logo";

export function AdminAuthGate({
  mode,
  email,
  onPreview,
  onSignIn,
  onSignOut,
  pending,
  error,
}: {
  mode: "loading" | "login" | "forbidden";
  email?: string;
  onPreview: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  pending: boolean;
  error: string | null;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1040px] items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Home" className="inline-flex items-center">
            <Logo aria-hidden />
          </Link>
          <Link
            href="/quizes"
            className="text-[13.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Quizes
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-[400px] rounded-[24px] border border-border bg-card p-6 shadow-[var(--shadow-popover)]">
          {mode === "loading" && (
            <p role="status" className="text-[14px] text-muted-foreground">
              Checking your session…
            </p>
          )}
          {mode === "forbidden" && (
            <div className="flex flex-col items-start">
              <div className="inline-flex size-10 items-center justify-center rounded-full bg-incorrect/15 text-incorrect-foreground">
                <ShieldAlert className="size-5" />
              </div>
              <h1 className="mt-4 text-[20px] font-bold tracking-[-0.02em]">
                Admin access required
              </h1>
              <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">
                Signed in as{" "}
                <span className="font-medium text-foreground">{email}</span>,
                which does not have admin permissions.
              </p>

              <div className="mt-6 flex w-full items-center gap-2.5">
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={pending}
                  className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-foreground px-4 text-[14px] font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <LogOut className="size-4" />
                  <span>Sign out</span>
                </button>
                <Link
                  href="/quizes"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-4 text-[14px] font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  Quizes
                </Link>
              </div>
            </div>
          )}
          {mode === "login" && (
            <div>
              <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Admin
              </span>
              <h1 className="mt-2.5 text-[22px] font-bold tracking-[-0.02em]">
                Sign in
              </h1>

              <button
                type="button"
                onClick={onSignIn}
                disabled={pending}
                className="mt-5 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-border bg-background px-4 text-[14px] font-semibold text-foreground transition-colors hover:border-foreground/30 hover:bg-secondary/60 active:scale-[0.98] disabled:opacity-50"
              >
                <span>Sign in</span>
              </button>
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="mt-3.5 text-[13px] text-incorrect-foreground"
            >
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={onPreview}
            className="mt-4 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-foreground px-4 text-[14px] font-semibold text-background"
          >
            Preview dashboard
          </button>
        </div>
      </main>
    </div>
  );
}
