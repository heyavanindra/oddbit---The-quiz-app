"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogOut, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { signIn, signOut } from "@/features/auth/client";

export function AdminAuthGate({
  mode,
  email,
}: {
  mode: "login" | "forbidden";
  email?: string;
}) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    if (googleLoading) return;
    setGoogleLoading(true);
    setError(null);
    try {
      const res = await signIn.social({
        provider: "google",
        callbackURL: "/admin",
      });
      if (res?.error) {
        setError(res.error.message || "Could not sign in with Google.");
        setGoogleLoading(false);
      }
    } catch {
      setError("Could not sign in with Google.");
      setGoogleLoading(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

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
          {mode === "forbidden" ? (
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
                  disabled={signingOut}
                  onClick={handleSignOut}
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
          ) : (
            <div>
              <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Admin
              </span>
              <h1 className="mt-2.5 text-[22px] font-bold tracking-[-0.02em]">
                Sign in
              </h1>

              <button
                type="button"
                disabled={googleLoading}
                onClick={handleGoogleSignIn}
                className="mt-5 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-border bg-background px-4 text-[14px] font-semibold text-foreground transition-colors hover:border-foreground/30 hover:bg-secondary/60 active:scale-[0.98] disabled:opacity-50"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="size-4 shrink-0"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>
                  {googleLoading ? "Signing in..." : "Continue with Google"}
                </span>
              </button>

              {error && (
                <p className="mt-3.5 text-center text-[13px] font-medium text-incorrect-foreground">
                  {error}
                </p>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
