"use client";

import { Avatar } from "@base-ui/react/avatar";
import { Menu } from "@base-ui/react/menu";
import { LogOut, Shield, User, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LogoMark } from "@/components/brand/logo";
import { hasAdminAccess } from "@/features/auth/admin-access";
import { authClient } from "@/features/auth/client";
import { clearQuizSessions } from "@/features/quiz/client/session-storage";
import { playTapPop, playTickSoft } from "@/lib/sound-effects";

function getInitials(
  name?: string | null,
  email?: string | null,
): string | null {
  const trimmedName = name?.trim();
  if (trimmedName) {
    const words = trimmedName.split(/\s+/);
    const first = Array.from(words[0] ?? "")[0];
    if (words.length >= 2) {
      const last = Array.from(words[words.length - 1] ?? "")[0];
      if (first && last) return `${first}${last}`.toUpperCase();
    }
    if (first) return first.toUpperCase();
  }

  const trimmedEmail = email?.trim();
  if (trimmedEmail) {
    const first = Array.from(trimmedEmail)[0];
    if (first) return first.toUpperCase();
  }

  return null;
}

export function AccountAvatar({
  callbackPath = "/quizes",
}: {
  callbackPath?: string;
}) {
  const { data: session, isPending: loadingSession } = authClient.useSession();
  const user = session?.user;

  const [menuOpen, setMenuOpen] = useState(false);
  const [modalMounted, setModalMounted] = useState(false);
  const [modalStatus, setModalStatus] = useState<"closed" | "open" | "closing">(
    "closed",
  );
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const openLoginModal = useCallback(() => {
    playTapPop();
    setAuthError(null);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setModalMounted(true);
    setModalStatus("closed");
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setModalStatus("open");
      });
    });
  }, []);

  const closeLoginModal = useCallback(() => {
    setModalStatus("closing");
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setModalMounted(false);
      setModalStatus("closed");
      closeTimerRef.current = null;
    }, 150);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!modalMounted || user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLoginModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalMounted, user, closeLoginModal]);

  async function signIn() {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: new URL(callbackPath, window.location.origin).href,
      });
      if (error) setAuthError("Couldn’t sign in with Google. Try again.");
    } catch {
      setAuthError("Couldn’t sign in with Google. Try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        setAuthError("Couldn’t sign out. Try again.");
        return;
      }
      clearQuizSessions();
      setMenuOpen(false);
      setModalMounted(false);
      setModalStatus("closed");
    } catch {
      setAuthError("Couldn’t sign out. Try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  if (user) {
    const initials = getInitials(user.name, user.email);

    return (
      <Menu.Root
        modal={false}
        open={menuOpen}
        onOpenChange={(next) => {
          setMenuOpen(next);
          setAuthError(null);
          if (next) playTickSoft();
        }}
      >
        <Menu.Trigger
          aria-label="Account"
          className="relative inline-flex size-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-secondary text-foreground ring-1 ring-border transition-transform hover:opacity-85 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Avatar.Root className="inline-flex size-full items-center justify-center overflow-hidden rounded-full">
            {user.image && (
              <Avatar.Image
                src={user.image}
                alt={user.name || user.email}
                referrerPolicy="no-referrer"
                className="size-full object-cover"
              />
            )}
            <Avatar.Fallback className="inline-flex size-full items-center justify-center bg-secondary text-[13px] font-semibold tracking-[-0.01em] text-foreground select-none">
              {initials ?? <User className="size-[15px]" strokeWidth={2} />}
            </Avatar.Fallback>
          </Avatar.Root>
        </Menu.Trigger>

        <Menu.Portal>
          <Menu.Positioner align="end" sideOffset={8} className="z-40">
            <Menu.Popup className="w-56 max-w-[calc(100vw-2rem)] origin-[var(--transform-origin)] rounded-[16px] border border-border bg-card p-1.5 text-foreground shadow-[var(--shadow-popover)] outline-none transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 motion-reduce:transition-none">
              <div className="px-2.5 py-2">
                {user.name && (
                  <p className="truncate text-[13.5px] font-semibold text-foreground">
                    {user.name}
                  </p>
                )}
                <p className="truncate text-[12.5px] text-muted-foreground">
                  {user.email}
                </p>
              </div>

              <Menu.Separator className="my-1 h-px bg-border" />

              {hasAdminAccess(user) && (
                <Menu.LinkItem
                  render={<Link href="/admin" />}
                  closeOnClick
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13.5px] font-medium text-foreground outline-none transition-colors data-[highlighted]:bg-secondary"
                >
                  <Shield
                    className="size-4 shrink-0 text-muted-foreground"
                    strokeWidth={2}
                  />
                  <span>Admin</span>
                </Menu.LinkItem>
              )}

              <Menu.Item
                closeOnClick={false}
                disabled={authBusy}
                onClick={() => void handleSignOut()}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13.5px] font-medium text-foreground outline-none transition-colors data-[highlighted]:bg-secondary data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60"
              >
                <LogOut
                  className="size-4 shrink-0 text-muted-foreground"
                  strokeWidth={2}
                />
                <span>{authBusy ? "Signing out…" : "Sign out"}</span>
              </Menu.Item>

              {authError && (
                <p
                  role="alert"
                  className="px-2.5 py-1.5 text-[12.5px] text-incorrect-foreground"
                >
                  {authError}
                </p>
              )}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={openLoginModal}
        disabled={loadingSession}
        aria-label="Log in"
        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform hover:opacity-85 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-70"
      >
        <User
          className={`size-[15px] ${loadingSession ? "text-muted-foreground" : ""}`}
          strokeWidth={2}
        />
      </button>

      {modalMounted &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={closeLoginModal}
            className={`t-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px] ${
              modalStatus === "open"
                ? "is-open"
                : modalStatus === "closing"
                  ? "is-closing"
                  : ""
            }`}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="login-modal-title"
              onClick={(e) => e.stopPropagation()}
              className={`t-modal w-full max-w-[380px] rounded-[24px] border border-border bg-card p-6 text-foreground shadow-[var(--shadow-popover)] ${
                modalStatus === "open"
                  ? "is-open"
                  : modalStatus === "closing"
                    ? "is-closing"
                    : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <LogoMark className="size-6 text-foreground" />
                  <h2
                    id="login-modal-title"
                    className="text-[18px] font-bold tracking-[-0.02em]"
                  >
                    Log in
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeLoginModal}
                  aria-label="Close"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors hover:text-foreground active:scale-95"
                >
                  <X className="size-4" />
                </button>
              </div>

              <p className="mt-2.5 text-[14px] leading-relaxed text-muted-foreground">
                Sign in to your Oddbit account.
              </p>

              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signIn()}
                className="mt-5 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-border bg-background px-4 text-[14.5px] font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-secondary/60 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="size-4.5 shrink-0"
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
                <span>{authBusy ? "Signing in…" : "Continue with Google"}</span>
              </button>

              {authError && (
                <p
                  role="alert"
                  className="mt-3 text-center text-[13px] text-incorrect-foreground"
                >
                  {authError}
                </p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
