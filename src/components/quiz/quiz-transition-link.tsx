"use client";

import {
  startTransition,
  type ComponentProps,
  type MouseEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Link } from "next-view-transitions";

type TransitionDirection = "open" | "close";

export interface QuizTransitionLinkProps extends ComponentProps<typeof Link> {
  /** Target [data-vt-ready="<value>"] attribute that signals full destination mount */
  waitForReady: string;
  /** Direction tag exposed on <html> as data-vt-dir during the View Transition */
  transitionDirection: TransitionDirection;
  /** Optional slug to pair this link with vt-quiz-card across /quizes <-> /quiz/[slug] */
  transitionSlug?: string;
}

type ViewTransitionLike = {
  finished: Promise<void>;
  ready: Promise<void>;
};

type DocumentWithViewTransition = Document & {
  startViewTransition?: (cb: () => Promise<void> | void) => ViewTransitionLike;
};

let activeTransitionId = 0;
let activeTransitionSlug: string | null = null;

export function getActiveTransitionSlug(): string | null {
  return activeTransitionSlug;
}

export function setActiveTransitionSlug(slug: string | null): void {
  activeTransitionSlug = slug;
}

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

function isElementVisible(el: Element): boolean {
  return el.getClientRects().length > 0;
}

function findReadyElement(readyKey: string): Element | null {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    const matches = document.querySelectorAll(
      `[data-vt-ready="${CSS.escape(readyKey)}"]`
    );
    for (const node of matches) {
      if (isElementVisible(node)) return node;
    }
    return null;
  }
  const nodes = document.querySelectorAll("[data-vt-ready]");
  for (const node of nodes) {
    if (node.getAttribute("data-vt-ready") === readyKey && isElementVisible(node)) {
      return node;
    }
  }
  return null;
}

function waitForTargetMount(readyKey: string, timeoutMs = 2200): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    let settleTimerId: ReturnType<typeof setTimeout> | null = null;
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
      if (settleTimerId !== null) {
        clearTimeout(settleTimerId);
        settleTimerId = null;
      }
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };

    const scheduleSettle = () => {
      if (settled || settleTimerId !== null) return;
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      // Next macrotask lets React flush layout effects/styles without relying on
      // requestAnimationFrame, which Chromium suppresses inside startViewTransition.
      settleTimerId = setTimeout(finish, 0);
    };

    const check = () => {
      if (findReadyElement(readyKey)) {
        scheduleSettle();
        return true;
      }
      return false;
    };

    timeoutId = setTimeout(finish, timeoutMs);

    if (check()) return;

    observer = new MutationObserver(() => {
      check();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "hidden", "class"],
    });
  });
}

/**
 * Suspense-safe View Transition link for /quizes <-> /quiz/[slug].
 * Holds document.startViewTransition open until [data-vt-ready="<waitForReady>"]
 * mounts in the DOM so Next.js streaming Suspense fallbacks never break layout morphs.
 */
export function QuizTransitionLink({
  href,
  as,
  replace,
  scroll,
  prefetch,
  onClick,
  waitForReady,
  transitionDirection,
  transitionSlug,
  ...rest
}: QuizTransitionLinkProps) {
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

    if (transitionDirection === "open" && transitionSlug) {
      activeTransitionSlug = transitionSlug;
      e.currentTarget.style.viewTransitionName = "vt-quiz-card";
    }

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
