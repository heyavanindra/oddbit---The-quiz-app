"use client";

import { Button, Modal } from "@heroui/react";
import { useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { authClient } from "@/features/auth/client";
import { GoogleIcon } from "@/features/auth/components/google-icon";
import { playTapPop } from "@/lib/sound-effects";

export interface GoogleSignInModalProps {
  trigger?: ReactNode;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  callbackPath?: string;
  heading?: string;
  description?: string;
}

export function GoogleSignInModal({
  trigger,
  isOpen,
  onOpenChange,
  callbackPath = "/quizes",
  heading = "Sign in to Oddbit",
  description = "Continue with Google to take quizzes and save your submissions.",
}: GoogleSignInModalProps) {
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    setAuthError(null);
    onOpenChange?.(next);
  }

  async function handleGoogleSignIn() {
    playTapPop();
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

  const backdrop = (
    <Modal.Backdrop
      variant="blur"
      isOpen={trigger ? undefined : isOpen}
      onOpenChange={trigger ? undefined : handleOpenChange}
    >
      <Modal.Container placement="center">
        <Modal.Dialog className="border border-border bg-card text-foreground shadow-[var(--shadow-popover)] sm:max-w-[360px]">
          <Modal.CloseTrigger className="bg-secondary text-muted-foreground hover:text-foreground" />
          <Modal.Header>
            <Modal.Icon className="bg-secondary text-foreground">
              <LogoMark className="size-5" aria-hidden />
            </Modal.Icon>
            <Modal.Heading className="text-[18px] font-bold tracking-[-0.02em] text-foreground">
              {heading}
            </Modal.Heading>
          </Modal.Header>
          <Modal.Body className="text-muted-foreground">
            <p>{description}</p>
            {authError && (
              <p
                role="alert"
                className="mt-3 text-[13px] text-incorrect-foreground"
              >
                {authError}
              </p>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button
              className="h-11 w-full rounded-full text-[14.5px] font-semibold [--button-bg:var(--primary)] [--button-bg-hover:color-mix(in_oklab,var(--primary)_90%,transparent)] [--button-bg-pressed:color-mix(in_oklab,var(--primary)_85%,transparent)] [--button-fg:var(--primary-foreground)]"
              isDisabled={authBusy}
              onPress={() => void handleGoogleSignIn()}
            >
              <GoogleIcon className="size-4 shrink-0" />
              <span>{authBusy ? "Signing in…" : "Continue with Google"}</span>
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );

  if (trigger) {
    return (
      <Modal isOpen={isOpen} onOpenChange={handleOpenChange}>
        {trigger}
        {backdrop}
      </Modal>
    );
  }

  return backdrop;
}
