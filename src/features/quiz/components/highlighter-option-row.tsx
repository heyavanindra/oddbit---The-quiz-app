"use client";

import { motion, useReducedMotion } from "motion/react";
import { Check, X } from "lucide-react";

const SWIPE_EASE = [0.22, 1, 0.36, 1] as const;

// Per-row uneven corners, slight tilt (-1.5deg..1.3deg), and chisel skew so adjacent marks feel hand-drawn
const STROKE_VARIANTS = [
  {
    rotate: -0.75,
    skewX: -5.5,
    borderRadius: "4px 12px 6px 14px / 10px 6px 12px 5px",
  },
  {
    rotate: 0.6,
    skewX: -4.5,
    borderRadius: "10px 5px 13px 6px / 6px 11px 5px 10px",
  },
  {
    rotate: -0.55,
    skewX: -6,
    borderRadius: "6px 14px 5px 11px / 11px 5px 10px 6px",
  },
  {
    rotate: 0.75,
    skewX: -5,
    borderRadius: "12px 6px 10px 5px / 5px 10px 12px 6px",
  },
] as const;

export type OptionVisualState = "idle" | "selected" | "correct" | "wrong";

export function HighlighterOptionRow({
  index,
  label,
  state,
  disabled = false,
  compact = false,
  multiple = false,
  onSelect,
}: {
  index: number;
  label: string;
  state: OptionVisualState;
  disabled?: boolean;
  compact?: boolean;
  multiple?: boolean;
  onSelect: () => void;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const isMarked = state !== "idle";
  const isSelected = state === "selected";
  const isCorrect = state === "correct";
  const isWrong = state === "wrong";

  const stroke = STROKE_VARIANTS[index % STROKE_VARIANTS.length];

  const strokeToneClass = isCorrect
    ? "marker-stroke-correct"
    : isWrong
      ? "marker-stroke-wrong"
      : "marker-stroke-selected";

  const markedTextClass = isCorrect
    ? "text-[#0A4A21] dark:text-[#D5FCE0]"
    : isWrong
      ? "text-[#7A1020] dark:text-[#FFD6D4]"
      : "text-foreground dark:text-[#F7F6F2]";

  return (
    <motion.button
      type="button"
      role={multiple ? "checkbox" : "radio"}
      aria-checked={isSelected || isWrong || (isCorrect && disabled)}
      disabled={disabled}
      onClick={onSelect}
      animate={
        isWrong && !reducedMotion ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }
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

      {/* Option text with organic low-slung rough paper-highlighter swipe */}
      <span
        className={`relative z-0 inline-block px-1.5 py-0.5 leading-snug font-semibold tracking-[-0.015em] ${
          compact ? "text-[14.5px]" : "text-[15.5px] sm:text-[16px]"
        }`}
      >
        <motion.span
          aria-hidden
          initial={false}
          animate={{
            scaleX: isMarked ? 1 : 0,
            opacity: isMarked ? 1 : 0,
            rotate: stroke.rotate,
            skewX: stroke.skewX,
          }}
          transition={
            reducedMotion
              ? { duration: 0.08 }
              : isMarked
                ? { duration: 0.28, ease: SWIPE_EASE }
                : { duration: 0.15, ease: SWIPE_EASE }
          }
          style={{ borderRadius: stroke.borderRadius }}
          className={`marker-stroke pointer-events-none absolute -inset-x-1.5 inset-y-0 -z-10 origin-left ${strokeToneClass}`}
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
