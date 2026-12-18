"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export function QuizLoadingReveal({
  loading,
  skeleton,
  children,
}: {
  loading: boolean;
  skeleton: ReactNode;
  children: ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const hidden = { opacity: 0, filter: "blur(2px)" };
  const visible = { opacity: 1, filter: "none" };
  const transition = {
    duration: reducedMotion ? 0 : 0.4,
    ease: "easeInOut",
  } as const;

  return (
    <div className="relative min-w-0">
      <AnimatePresence initial={false} mode="popLayout">
        {loading ? (
          <motion.div
            key="skeleton"
            exit={reducedMotion ? { opacity: 0 } : hidden}
            transition={transition}
            className="pointer-events-none flow-root"
          >
            {skeleton}
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={reducedMotion ? false : hidden}
            animate={{ ...visible, transitionEnd: visible }}
            transition={transition}
            className="flow-root"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
