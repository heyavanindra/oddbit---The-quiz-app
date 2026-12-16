"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

export type StickerKind =
  | "map"
  | "deck"
  | "bolt"
  | "compass"
  | "json"
  | "file"
  | "clock"
  | "rules"
  | "phone"
  | "link"
  | "pin"
  | "tag";

const INK_EASE = [0.22, 1, 0.36, 1] as const;

function StickerFrame({
  children,
  className = "",
  viewBox = "0 0 36 36",
}: {
  children: ReactNode;
  className?: string;
  viewBox?: string;
}) {
  return (
    <svg
      viewBox={viewBox}
      aria-hidden
      className={`inline-block shrink-0 overflow-visible [filter:drop-shadow(0_2px_2.5px_rgba(20,18,16,0.16))] ${className}`}
    >
      {children}
    </svg>
  );
}

/**
 * Oddbit 4-layer die-cut vinyl stickers:
 * 1. White outer die-cut silhouette contour
 * 2. Warm directional drop shadow
 * 3. Bold #141210 ink stroke
 * 4. Flat Oddbit spot fills
 */
export function DieCutSticker({
  kind,
  className = "size-[0.86em]",
}: {
  kind: StickerKind;
  className?: string;
}) {
  switch (kind) {
    case "map":
      return (
        <StickerFrame className={className}>
          <path
            d="M5 10.5 13.5 7l9 3.5L31 7v18.5L22.5 29l-9-3.5L5 29V10.5Z"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M5 10.5 13.5 7l9 3.5L31 7v18.5L22.5 29l-9-3.5L5 29V10.5Z"
            fill="#F9F8F4"
            stroke="#141210"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 7v18.5M22.5 10.5V29"
            stroke="#141210"
            strokeWidth="1.6"
            strokeOpacity="0.25"
          />
          <path
            d="M9.5 21.5c3-5.5 7.5-1.5 11.5-6.5 1.8-2.2 3.8-2.8 5.5-2"
            fill="none"
            stroke="#5347E6"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle
            cx="25.5"
            cy="13"
            r="3"
            fill="#FE9514"
            stroke="#141210"
            strokeWidth="1.8"
          />
        </StickerFrame>
      );

    case "deck":
      return (
        <StickerFrame className={className}>
          <g transform="rotate(-7 18 18)">
            <rect
              x="5.5"
              y="6"
              width="25"
              height="24"
              rx="6"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="5.6"
            />
            <rect
              x="5.5"
              y="6"
              width="25"
              height="24"
              rx="6"
              fill="#141210"
              stroke="#141210"
              strokeWidth="2.2"
            />
            <rect
              x="10"
              y="11.5"
              width="12"
              height="3.2"
              rx="1.6"
              fill="#C5BDFF"
            />
            <rect
              x="10"
              y="17.2"
              width="8.5"
              height="2.8"
              rx="1.4"
              fill="#FFFFFF"
              fillOpacity="0.88"
            />
            <circle
              cx="24.5"
              cy="22.5"
              r="3.8"
              fill="#35D06A"
              stroke="#141210"
              strokeWidth="1.6"
            />
            <path
              d="M22.9 22.6 24.1 23.8 26.2 21.4"
              fill="none"
              stroke="#141210"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </StickerFrame>
      );

    case "bolt":
      return (
        <StickerFrame className={className}>
          <path
            d="M20.5 4.5 9.5 19.5h8.2l-2.2 12L26.5 16.5h-8.2l2.2-12Z"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="6.2"
            strokeLinejoin="round"
          />
          <path
            d="M20.5 4.5 9.5 19.5h8.2l-2.2 12L26.5 16.5h-8.2l2.2-12Z"
            fill="#FE9514"
            stroke="#141210"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
        </StickerFrame>
      );

    case "compass":
      return (
        <StickerFrame className={className}>
          <circle
            cx="18"
            cy="18"
            r="12.5"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="5.5"
          />
          <circle
            cx="18"
            cy="18"
            r="12.5"
            fill="#F9F8F4"
            stroke="#141210"
            strokeWidth="2.3"
          />
          <path
            d="m23.2 12.8-3.4 7.8-7 2.6 3.4-7.8 7-2.6Z"
            fill="#5347E6"
            stroke="#141210"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="18" r="1.8" fill="#FFFFFF" />
        </StickerFrame>
      );

    case "json":
      return (
        <StickerFrame className={className}>
          <g transform="rotate(-5 18 18)">
            <rect
              x="5"
              y="7"
              width="26"
              height="22"
              rx="6.5"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="5.8"
            />
            <rect
              x="5"
              y="7"
              width="26"
              height="22"
              rx="6.5"
              fill="#141210"
              stroke="#141210"
              strokeWidth="2.2"
            />
            <path
              d="M14.5 13c-1.8 0-2.4.8-2.4 2.2v1.3c0 1-.6 1.5-1.6 1.5 1 0 1.6.5 1.6 1.5v1.3c0 1.4.6 2.2 2.4 2.2"
              fill="none"
              stroke="#C5BDFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M21.5 13c1.8 0 2.4.8 2.4 2.2v1.3c0 1 .6 1.5 1.6 1.5-1 0-1.6.5-1.6 1.5v1.3c0 1.4-.6 2.2-2.4 2.2"
              fill="none"
              stroke="#35D06A"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </StickerFrame>
      );

    case "file":
      return (
        <StickerFrame className={className}>
          <g transform="rotate(-6 18 18)">
            <path
              d="M9 5.5h12l6 6V30.5H9V5.5Z"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="6"
              strokeLinejoin="round"
            />
            <path
              d="M9 5.5h12l6 6V30.5H9V5.5Z"
              fill="#FFFFFF"
              stroke="#141210"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <path
              d="M21 5.5v6h6"
              fill="#E7E6FF"
              stroke="#141210"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M13 17h10M13 21.5h10M13 26h6"
              stroke="#5347E6"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        </StickerFrame>
      );

    case "clock":
      return (
        <StickerFrame className={className}>
          <circle
            cx="18"
            cy="19"
            r="11.5"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="5.8"
          />
          <path
            d="M14.5 4.5h7"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle
            cx="18"
            cy="19"
            r="11.5"
            fill="#FFFFFF"
            stroke="#141210"
            strokeWidth="2.3"
          />
          <path
            d="M14.5 4.5h7"
            stroke="#141210"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M18 13.5V19l4.2 2.4"
            fill="none"
            stroke="#5347E6"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </StickerFrame>
      );

    case "rules":
      return (
        <StickerFrame className={className}>
          <g transform="rotate(-10 18 18)">
            <rect
              x="4.5"
              y="11"
              width="27"
              height="14"
              rx="4"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="5.8"
            />
            <rect
              x="4.5"
              y="11"
              width="27"
              height="14"
              rx="4"
              fill="#FE9514"
              stroke="#141210"
              strokeWidth="2.3"
            />
            <path
              d="M10.5 11.5v5.2M15.5 11.5v3.6M20.5 11.5v5.2M25.5 11.5v3.6"
              stroke="#141210"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        </StickerFrame>
      );

    case "phone":
      return (
        <StickerFrame className={className}>
          <g transform="rotate(-8 18 18)">
            <rect
              x="9.5"
              y="5"
              width="17"
              height="26"
              rx="4.2"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="6"
            />
            <circle
              cx="26.5"
              cy="7.5"
              r="3.4"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="4.5"
            />
            <rect
              x="9.5"
              y="5"
              width="17"
              height="26"
              rx="4.2"
              fill="#E7E6FF"
              stroke="#141210"
              strokeWidth="2.3"
            />
            <path
              d="M15.5 8.6h5"
              stroke="#141210"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M12.5 18 22 11.5M14.5 23.5 23 17.8"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeOpacity="0.9"
            />
            <circle
              cx="26.5"
              cy="7.5"
              r="3.2"
              fill="#FE9514"
              stroke="#141210"
              strokeWidth="1.8"
            />
          </g>
        </StickerFrame>
      );

    case "link":
      return (
        <StickerFrame className={className}>
          <g transform="rotate(-12 18 18)">
            <rect
              x="5"
              y="11"
              width="26"
              height="14"
              rx="7"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="5.6"
            />
            <rect
              x="5"
              y="11"
              width="15"
              height="14"
              rx="7"
              fill="#FFFFFF"
              stroke="#141210"
              strokeWidth="2.3"
            />
            <rect
              x="16"
              y="11"
              width="15"
              height="14"
              rx="7"
              fill="#35D06A"
              stroke="#141210"
              strokeWidth="2.3"
            />
            <path
              d="M14.5 18h7"
              stroke="#141210"
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          </g>
        </StickerFrame>
      );

    case "pin":
      return (
        <StickerFrame className={className}>
          <path
            d="M18 32s9.5-9.2 9.5-16.5a9.5 9.5 0 1 0-19 0C8.5 22.8 18 32 18 32Z"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M18 32s9.5-9.2 9.5-16.5a9.5 9.5 0 1 0-19 0C8.5 22.8 18 32 18 32Z"
            fill="#EA363F"
            stroke="#141210"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <circle
            cx="18"
            cy="15.5"
            r="3.4"
            fill="#FFFFFF"
            stroke="#141210"
            strokeWidth="1.9"
          />
        </StickerFrame>
      );

    case "tag":
      return (
        <StickerFrame className={className}>
          <g transform="rotate(-14 18 18)">
            <path
              d="M7 10.5h11.5L29 21 19 31 8.5 20.5V10.5H7Z"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="5.5"
              strokeLinejoin="round"
            />
            <path
              d="M8.5 10.5H19l10 10L19.5 30l-11-11V10.5Z"
              fill="#FE9514"
              stroke="#141210"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <circle
              cx="14.2"
              cy="15.8"
              r="2"
              fill="#FFFFFF"
              stroke="#141210"
              strokeWidth="1.6"
            />
          </g>
        </StickerFrame>
      );
  }
}

const INK_ARROWS = {
  "up-right": {
    viewBox: "0 0 28 24",
    shaft: "M3 20.5C11 19.5 18 14 22.5 5",
    head: "M16.5 5.6 22.8 4.4 24.4 10.6",
    defaultDelay: 0.72,
  },
  "right-down": {
    viewBox: "0 0 38 30",
    shaft: "M3 7.5C14.5 6 24.5 11 29.5 23.5",
    head: "M23.5 21.8 29.8 24.5 32.5 18.2",
    defaultDelay: 0.9,
  },
  "left-down": {
    viewBox: "0 0 38 30",
    shaft: "M35 7.5C23.5 6 13.5 11 8.5 23.5",
    head: "M14.5 21.8 8.2 24.5 5.5 18.2",
    defaultDelay: 0.82,
  },
} as const;

export type InkArrowDirection = keyof typeof INK_ARROWS;

/**
 * Hand-drawn curved electric-indigo ink arrows drawn with motion/react pathLength.
 */
export function InkArrow({
  direction,
  delay,
  className = "",
}: {
  direction: InkArrowDirection;
  delay?: number;
  className?: string;
}) {
  const arrow = INK_ARROWS[direction];
  const resolvedDelay = delay ?? arrow.defaultDelay;

  return (
    <svg
      viewBox={arrow.viewBox}
      fill="none"
      aria-hidden
      className={`inline-block shrink-0 text-ink-accent ${className}`}
    >
      <motion.path
        d={arrow.shaft}
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.3, delay: resolvedDelay, ease: INK_EASE }}
      />
      <motion.path
        d={arrow.head}
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{
          duration: 0.18,
          delay: resolvedDelay + 0.18,
          ease: INK_EASE,
        }}
      />
    </svg>
  );
}

/**
 * Signature Centerpiece: hand-drawn ink squircle filled with continuous
 * diagonal Electric Periwinkle (#C5BDFF) hatching using motion/react pathLength.
 */
export function HatchedQuizSquircle({
  className = "size-[68px]",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 92 92"
      fill="none"
      aria-hidden
      className={`overflow-visible ${className}`}
    >
      {/* 1. Diagonal marker hatching scribbles in */}
      <motion.path
        d="M22 20 34 15 16 34 48 15 14 48 62 15 15 62 74 19 19 74 77 32 30 77 77 45 45 77 75 60 61 76"
        stroke="var(--highlighter)"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{
          duration: 0.72,
          delay: 0.78,
          ease: [0.25, 0.85, 0.35, 1],
        }}
      />

      {/* 2. Organic squircle ink outline draws clockwise */}
      <motion.path
        d="M20 71C15 63 14.5 30 19.5 21C24.5 12 61.5 12.5 69.5 19.5C77.5 26.5 76.5 61.5 69.5 69.5C62.5 77.5 25 79 20 71Z"
        stroke="var(--foreground)"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.48, delay: 0.42, ease: [0.45, 0, 0.2, 1] }}
      />

      {/* 3. Oddbit 2x2 mark + indigo spark ticks pop in */}
      <motion.g
        initial={{ opacity: 0, scale: 0.75 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{
          type: "spring",
          stiffness: 420,
          damping: 22,
          delay: 1.38,
        }}
        style={{ transformOrigin: "46px 46px" }}
        fill="#141210"
        fillOpacity="0.88"
      >
        <rect x="31" y="31" width="12" height="12" rx="3.4" />
        <rect x="47" y="31" width="12" height="12" rx="3.4" />
        <rect x="31" y="47" width="12" height="12" rx="3.4" />
        <circle cx="53" cy="53" r="6" />
      </motion.g>

      <motion.g
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{
          type: "spring",
          stiffness: 460,
          damping: 20,
          delay: 1.44,
        }}
        style={{ transformOrigin: "80px 14px" }}
        stroke="var(--ink-accent)"
        strokeWidth="3.2"
        strokeLinecap="round"
      >
        <path d="M77 12l5-6" />
        <path d="M82 18l7-2" />
      </motion.g>

      {/* 4. Warm tangerine ribbon curl draws last */}
      <motion.path
        d="M62 66c3-7 13-6 11 2-1.8 6.5-10 4-7-2.5 3-6.5 12 1 18 14"
        stroke="var(--spark)"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.28, delay: 1.48, ease: INK_EASE }}
      />
    </svg>
  );
}

/**
 * Organic chisel-tip highlighter marker stroke built as a 3-piece seamless SVG
 * (un-squished semicircular left cap + subtle wavy middle + rising semicircular right cap)
 * so short ("quiz") and long ("trivia quiz") pills keep plump, hand-drawn rounded endcaps.
 */
export function HighlighterStroke({ variant = 0 }: { variant?: 0 | 1 | 2 }) {
  const middlePaths = [
    // Variant 0: gentle dip in center, soft rise toward right cap
    "M0 9.5 C34 11.5 66 8 100 5.5 L100 65.5 C68 65 34 67.5 0 67 Z",
    // Variant 1: slight top arch, smooth organic bottom
    "M0 9.5 C36 8 64 9 100 5.5 L100 65.5 C64 67 36 65.5 0 67 Z",
    // Variant 2: subtle S-wave brush stroke
    "M0 9.5 C30 11 70 7 100 5.5 L100 65.5 C70 64.5 30 68 0 67 Z",
  ];
  const tilts = ["-rotate-[1.1deg]", "-rotate-[1.5deg]", "-rotate-[0.9deg]"];

  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-0 z-0 flex items-stretch ${tilts[variant]}`}
    >
      {/* Left plump semicircular marker cap (never stretched) */}
      <svg
        viewBox="0 0 36 72"
        preserveAspectRatio="xMaxYMid meet"
        className="h-full w-auto shrink-0 overflow-visible"
      >
        <path
          d="M36 9.5 C27 9.5 19 9.5 13 13 C3.5 18.5 0.5 31 2.5 45 C4.5 59.5 14 68.5 26 67.5 C30 67.2 33 67 36 67 Z"
          fill="var(--highlighter)"
        />
      </svg>

      {/* Seamless organic wavy body (stretches to exact word width) */}
      <svg
        viewBox="0 0 100 72"
        preserveAspectRatio="none"
        className="-mx-[1.5px] h-full min-w-[8px] flex-1"
      >
        <path d={middlePaths[variant]} fill="var(--highlighter)" />
      </svg>

      {/* Right plump semicircular marker cap with slight organic upward swell */}
      <svg
        viewBox="0 0 38 72"
        preserveAspectRatio="xMinYMid meet"
        className="h-full w-auto shrink-0 overflow-visible"
      >
        <path
          d="M0 5.5 C7 4.2 14.5 3 21.5 5.5 C33.5 9.8 38 22.5 36.5 37.5 C35 52.5 26 63.5 12.5 65 C8 65.5 4 65.5 0 65.5 Z"
          fill="var(--highlighter)"
        />
      </svg>
    </span>
  );
}
