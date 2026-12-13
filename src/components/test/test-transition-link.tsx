"use client";

import {
  startTransition,
  type ComponentProps,
  type MouseEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Link } from "next-view-transitions";

type TransitionDirection = "open" | "close";

export interface TestTransitionLinkProps extends ComponentProps<typeof Link> {
  /** Target [data-vt-ready="<value>"] attribute that signals full destination mount */
  waitForReady: string;
  /** Direction tag exposed on <html> as data-vt-dir during the View Transition */
  transitionDirection: TransitionDirection;
}

type ViewTransitionLike = {
  finished: Promise<void>;
  ready: Promise<void>;
};

type DocumentWithViewTransition = Document & {
  startViewTransition?: (cb: () => Promise<void> | void) => ViewTransitionLike;
};

let activeTransitionId = 0;

function isModifiedClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  const target = event.currentTarget.getAttribute("target");
  return Boolean(
    (target && target !== "_self") ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
  );
}

function findReadyElement(readyKey: string): Element | null {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return document.querySelector(`[data-vt-ready="${CSS.escape(readyKey)}"]`);
  }
  const nodes = document.querySelectorAll("[data-vt-ready]");
  for (const node of nodes) {
    if (node.getAttribute("data-vt-ready") === readyKey) {
      return node;
    }
  }
  return null;
}

function waitForTargetMount(readyKey: string, timeoutMs = 2200): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    let rafId = 0;
    let observer: MutationObserver | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const settleAfterPaint = () => {
      if (settled) return;
      settled = true;
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        resolve();
      });
    };

    const check = () => {
      if (findReadyElement(readyKey)) {
        settleAfterPaint();
        return true;
      }
      return false;
    };

    timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    }, timeoutMs);

    if (check()) return;

    observer = new MutationObserver(() => {
      check();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

/**
 * Suspense-safe View Transition link for /test <-> /test/[slug].
 * Holds document.startViewTransition open until [data-vt-ready="<waitForReady>"]
 * mounts in the DOM so Next.js streaming Suspense fallbacks never break layout morphs.
 */
export function TestTransitionLink({
  href,
  as,
  replace,
  scroll,
  prefetch,
  onClick,
  waitForReady,
  transitionDirection,
  ...rest
}: TestTransitionLinkProps) {
  const router = useRouter();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || isModifiedClick(e)) {
      return;
    }

    if (typeof document === "undefined") {
      return;
    }

    const doc = document as DocumentWithViewTransition;
    const targetUrl =
      typeof as === "string"
        ? as
        : typeof href === "string"
          ? href
          : null;

    if (typeof doc.startViewTransition !== "function" || !targetUrl) {
      return;
    }

    e.preventDefault();

    activeTransitionId += 1;
    const transitionId = activeTransitionId;
    document.documentElement.dataset.vtDir = transitionDirection;

    const transition = doc.startViewTransition(async () => {
      const readyPromise = waitForTargetMount(waitForReady);
      startTransition(() => {
        if (replace) {
          router.replace(targetUrl, { scroll: scroll ?? true });
        } else {
          router.push(targetUrl, { scroll: scroll ?? true });
        }
      });
      await readyPromise;
    });

    transition.finished
      .catch(() => {})
      .finally(() => {
        if (activeTransitionId === transitionId) {
          delete document.documentElement.dataset.vtDir;
        }
      });
  };

  return (
    <Link
      href={href}
      as={as}
      replace={replace}
      scroll={scroll}
      prefetch={prefetch ?? true}
      onClick={handleClick}
      {...rest}
    />
  );
}
