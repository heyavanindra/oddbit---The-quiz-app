"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import styles from "./submission-status.module.css";

const SCORING_MESSAGES = ["Scoring your answers…", "Preparing your results…"];
const OPENING_MESSAGE = "Opening submission…";
const SWAP = { duration: 0.15, ease: "easeInOut" } as const;

export function SubmissionStatus({ opening }: { opening: boolean }) {
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const status = opening ? OPENING_MESSAGE : SCORING_MESSAGES[0];
  const message = opening ? OPENING_MESSAGE : SCORING_MESSAGES[index];

  useEffect(() => {
    if (opening || reducedMotion) return;

    const timer = window.setInterval(() => {
      setIndex((previous) => (previous + 1) % SCORING_MESSAGES.length);
    }, 2000);

    return () => window.clearInterval(timer);
  }, [opening, reducedMotion]);

  return (
    <p>
      <span role="status" className="sr-only">
        {status}
      </span>
      <span
        aria-hidden="true"
        className="relative inline-grid text-muted-foreground"
      >
        {[...SCORING_MESSAGES, OPENING_MESSAGE].map((text) => (
          <span key={text} className="invisible col-start-1 row-start-1">
            {text}
          </span>
        ))}
        {reducedMotion ? (
          <span className="absolute inset-x-0 top-0">{status}</span>
        ) : (
          <AnimatePresence initial={false}>
            <motion.span
              key={message}
              className={`absolute inset-x-0 top-0 ${styles.shimmer}`}
              initial={{ y: 8, opacity: 0, filter: "blur(2px)" }}
              animate={{
                y: 0,
                opacity: 1,
                filter: "blur(0px)",
                transition: { ...SWAP, delay: 0.05 },
              }}
              exit={{
                y: -8,
                opacity: 0,
                filter: "blur(2px)",
                transition: SWAP,
              }}
            >
              {message}
            </motion.span>
          </AnimatePresence>
        )}
      </span>
    </p>
  );
}
