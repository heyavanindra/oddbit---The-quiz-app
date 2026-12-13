"use client";

import { motion, useReducedMotion } from "motion/react";
import { Check, X } from "lucide-react";

const SWIPE_EASE = [0.22, 1, 0.36, 1] as const;

// Subtle per-row hand-drawn tilt & chisel-tip corner variation so adjacent options feel hand-marked
const STROKE_VARIANTS = [
  "-rotate-[0.65deg] rounded-tl-[10px] rounded-tr-[7px] rounded-br-[11px] rounded-bl-[8px]",
  "rotate-[0.45deg] rounded-tl-[8px] rounded-tr-[11px] rounded-br-[8px] rounded-bl-[10px]",
  "-rotate-[0.5deg] rounded-tl-[11px] rounded-tr-[8px] rounded-br-[9px] rounded-bl-[7px]",
  "rotate-[0.55deg] rounded-tl-[7px] rounded-tr-[10px] rounded-br-[11px] rounded-bl-[9px]",
];

export type OptionVisualState = "idle" | "selected" | "correct" | "wrong";

export function HighlighterOptionRow({
  index,
  label,
  state,
  disabled = false,
  compact = false,
  onSelect,
}: {
  index: number;
  label: string;
  state: OptionVisualState;
  disabled?: boolean;
  compact?: boolean;
  onSelect: () => void;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const isMarked = state !== "idle";
  const isSelected = state === "selected";
  const isCorrect = state === "correct";
  const isWrong = state === "wrong";

  const strokeVariant = STROKE_VARIANTS[index % STROKE_VARIANTS.length];

  const highlightBg = isCorrect
    ? "bg-[#B7F0C7] dark:bg-[#235734]"
    : isWrong
      ? "bg-[#FFD5D2] dark:bg-[#5E2424]"
      : "bg-highlighter";

  const markedTextClass = isCorrect
    ? "text-[#0A4A21] dark:text-[#D5FCE0]"
    : isWrong
      ? "text-[#7A1020] dark:text-[#FFD6D4]"
      : "text-highlighter-foreground";

  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={isSelected || isWrong || (isCorrect && disabled)}
      disabled={disabled}
      onClick={onSelect}
      animate={
        isWrong && !reducedMotion
          ? { x: [0, -5, 5, -3, 3, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.24 }}
      className={`group flex w-full cursor-pointer items-center gap-3.5 text-left transition-transform duration-100 active:scale-[0.99] focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default ${
        compact ? "min-h-[46px] py-2.5" : "min-h-[54px] py-3.5"
      }`}
    >
      {/* Left tactile circle: shortcut number at rest -> inked check / grade mark when marked */}
      <span
        className={`relative inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-[12px] font-bold tabular-nums transition-colors duration-150 ${
          isCorrect
            ? "border-correct bg-correct text-[#141210]"
            : isWrong
              ? "border-incorrect bg-incorrect text-white"
              : isSelected
                ? "border-foreground bg-foreground text-background"
                : "border-border-dashed bg-background text-muted-foreground group-hover:border-foreground/50 group-hover:text-foreground"
        }`}
      >
        {isCorrect ? (
          <motion.span
            initial={reducedMotion ? false : { scale: 0.6, y: 2 }}
            animate={{ scale: 1, y: [2, -3, 0] }}
            transition={{ type: "spring", stiffness: 460, damping: 20 }}
            className="inline-flex"
          >
            <Check className="size-3.5" strokeWidth={3} />
          </motion.span>
        ) : isWrong ? (
          <X className="size-3.5" strokeWidth={3} />
        ) : isSelected ? (
          <motion.span
            initial={reducedMotion ? false : { scale: 0.65 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 24 }}
            className="inline-flex"
          >
            <Check className="size-3.5" strokeWidth={3} />
          </motion.span>
        ) : (
          index + 1
        )}
      </span>

      {/* Option text with natural left-to-right paper highlighter swipe */}
      <span
        className={`relative inline-block px-2 py-0.5 leading-snug font-semibold tracking-[-0.015em] ${
          compact ? "text-[14.5px]" : "text-[15.5px] sm:text-[16px]"
        }`}
      >
        <motion.span
          aria-hidden
          initial={false}
          animate={{
            scaleX: isMarked ? 1 : 0,
            opacity: isMarked ? 1 : 0,
          }}
          transition={
            reducedMotion
              ? { duration: 0.08 }
              : isMarked
                ? { duration: 0.26, ease: SWIPE_EASE }
                : { duration: 0.15, ease: SWIPE_EASE }
          }
          className={`pointer-events-none absolute -inset-x-0.5 inset-y-0 origin-left transition-colors duration-200 ${strokeVariant} ${highlightBg}`}
        />
        <span
          className={`relative z-10 transition-colors duration-150 ${
            isMarked
              ? markedTextClass
              : "text-foreground/88 group-hover:text-foreground"
          }`}
        >
          {label}
        </span>
      </span>
    </motion.button>
  );
}
