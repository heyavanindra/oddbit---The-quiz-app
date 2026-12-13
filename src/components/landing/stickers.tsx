"use client";

import type { ReactNode } from "react";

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
 * 1. White outer die-cut silhouette stroke (paint-order: stroke fill)
 * 2. Warm directional drop shadow
 * 3. Bold carbon-espresso #141210 ink contour
 * 4. Flat Oddbit spot fills (#C5BDFF, #5347E6, #FE9514, #35D06A, #EA363F)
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
          {/* Folded sketchbook map with indigo trail & tangerine pin */}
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
          <circle cx="25.5" cy="13" r="3" fill="#FE9514" stroke="#141210" strokeWidth="1.8" />
        </StickerFrame>
      );

    case "deck":
      return (
        <StickerFrame className={className}>
          <g transform="rotate(-6 18 18)">
            <rect
              x="7"
              y="7"
              width="22"
              height="22"
              rx="5.5"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="6"
            />
            <rect
              x="7"
              y="7"
              width="22"
              height="22"
              rx="5.5"
              fill="#FFFFFF"
              stroke="#141210"
              strokeWidth="2.3"
            />
            <rect x="11.5" y="12.5" width="13" height="3.2" rx="1.6" fill="#5347E6" />
            <rect x="11.5" y="18.2" width="9" height="2.6" rx="1.3" fill="#C5BDFF" />
            <circle cx="23.5" cy="23.5" r="2.6" fill="#35D06A" stroke="#141210" strokeWidth="1.6" />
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
          <circle cx="18" cy="18" r="12.5" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="5.5" />
          <circle cx="18" cy="18" r="12.5" fill="#F9F8F4" stroke="#141210" strokeWidth="2.3" />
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
            <path d="M21 5.5v6h6" fill="#E7E6FF" stroke="#141210" strokeWidth="2" strokeLinejoin="round" />
            <path d="M13 17h10M13 21.5h10M13 26h6" stroke="#5347E6" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        </StickerFrame>
      );

    case "clock":
      return (
        <StickerFrame className={className}>
          <circle cx="18" cy="19" r="11.5" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="5.8" />
          <path d="M14.5 4.5h7" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          <circle cx="18" cy="19" r="11.5" fill="#FFFFFF" stroke="#141210" strokeWidth="2.3" />
          <path d="M14.5 4.5h7" stroke="#141210" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18 13.5V19l4.2 2.4" fill="none" stroke="#5347E6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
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
            <circle cx="26.5" cy="7.5" r="3.4" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="4.5" />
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
            <circle cx="26.5" cy="7.5" r="3.2" fill="#FE9514" stroke="#141210" strokeWidth="1.8" />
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
            <path d="M14.5 18h7" stroke="#141210" strokeWidth="2.3" strokeLinecap="round" />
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
          <circle cx="18" cy="15.5" r="3.4" fill="#FFFFFF" stroke="#141210" strokeWidth="1.9" />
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
            <circle cx="14.2" cy="15.8" r="2" fill="#FFFFFF" stroke="#141210" strokeWidth="1.6" />
          </g>
        </StickerFrame>
      );
  }
}

/**
 * Hand-drawn curved electric-indigo ink arrows (mirrors the reference study's
 * zero-friction micro-onboarding pointers, re-colored in Oddbit's --ink-accent).
 */
export function InkArrow({
  direction,
  className = "",
}: {
  direction: "up-right" | "right-down";
  className?: string;
}) {
  if (direction === "up-right") {
    return (
      <svg
        viewBox="0 0 28 24"
        fill="none"
        aria-hidden
        className={`inline-block shrink-0 text-ink-accent ${className}`}
      >
        <path
          d="M3 20.5C11 19.5 18 14 22.5 5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          className="oddbit-draw-arrow"
        />
        <path
          d="M16.5 5.6 22.8 4.4 24.4 10.6"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="oddbit-draw-arrow"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 38 30"
      fill="none"
      aria-hidden
      className={`inline-block shrink-0 text-ink-accent ${className}`}
    >
      <path
        d="M3 7.5C14.5 6 24.5 11 29.5 23.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="oddbit-draw-arrow-late"
      />
      <path
        d="M23.5 21.8 29.8 24.5 32.5 18.2"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="oddbit-draw-arrow-late"
      />
    </svg>
  );
}

/**
 * Signature Centerpiece for the Sticker Arc:
 * Hand-drawn ink squircle filled with continuous diagonal Electric Periwinkle (#C5BDFF)
 * marker hatching, electric indigo sparks, and a warm tangerine ribbon curl — subtly
 * echoing Oddbit's 2×2 "odd bit" grid inside!
 */
export function HatchedQuizSquircle({ className = "size-[68px]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 92 92"
      fill="none"
      aria-hidden
      className={`overflow-visible ${className}`}
    >
      {/* Continuous zigzag diagonal marker fill in Oddbit Periwinkle (#C5BDFF) */}
      <path
        d="M22 20 34 15 16 34 48 15 14 48 62 15 15 62 74 19 19 74 77 32 30 77 77 45 45 77 75 60 61 76"
        stroke="var(--highlighter)"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="oddbit-draw-hatch"
      />

      {/* Organic hand-drawn squircle ink outline */}
      <path
        d="M20 71C15 63 14.5 30 19.5 21C24.5 12 61.5 12.5 69.5 19.5C77.5 26.5 76.5 61.5 69.5 69.5C62.5 77.5 25 79 20 71Z"
        stroke="var(--foreground)"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="oddbit-draw-squircle"
      />

      {/* Subtle 2x2 Oddbit mark inside the hatched squircle (3 squares + 1 odd circle) */}
      <g className="oddbit-pop-flourish" fill="#141210" fillOpacity="0.88">
        <rect x="31" y="31" width="12" height="12" rx="3.4" />
        <rect x="47" y="31" width="12" height="12" rx="3.4" />
        <rect x="31" y="47" width="12" height="12" rx="3.4" />
        <circle cx="53" cy="53" r="6" />
      </g>

      {/* Indigo energy spark ticks at top-right */}
      <g className="oddbit-pop-flourish" stroke="var(--ink-accent)" strokeWidth="3.2" strokeLinecap="round">
        <path d="M77 12l5-6" />
        <path d="M82 18l7-2" />
      </g>

      {/* Warm tangerine ribbon curl at bottom-right */}
      <path
        d="M62 66c3-7 13-6 11 2-1.8 6.5-10 4-7-2.5 3-6.5 12 1 18 14"
        stroke="var(--spark)"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="oddbit-draw-curl"
      />
    </svg>
  );
}

/**
 * Organic chisel-tip highlighter marker SVG paths behind interactive words.
 * Three subtly distinct hand-drawn silhouettes so stacked lines never clone.
 */
export function HighlighterStroke({ variant }: { variant: 0 | 1 | 2 }) {
  const paths = [
    "M14 11C58 8 158 7 204 10C214 11 218 22 217 34C216 46 209 55 198 56C148 58 64 56 16 58C6 58 2 47 3 34C4 21 6 12 14 11Z",
    "M12 13C66 10 144 8 206 11C215 12 218 24 216 36C214 48 207 56 196 56C136 57 70 59 15 56C5 55 2 44 3 33C4 22 5 14 12 13Z",
    "M15 10C62 12 152 6 205 10C215 11 218 22 217 35C216 47 208 56 197 57C142 56 58 58 14 56C5 55 2 45 3 32C4 19 7 10 15 10Z",
  ];
  const tilts = ["-rotate-[1.3deg]", "-rotate-[1.7deg]", "-rotate-[1.1deg]"];

  return (
    <svg
      viewBox="0 0 220 66"
      preserveAspectRatio="none"
      aria-hidden
      className={`pointer-events-none absolute -inset-x-[0.24em] -inset-y-[0.06em] -z-10 h-[1.14em] w-[calc(100%+0.48em)] ${tilts[variant]}`}
    >
      <path d={paths[variant]} fill="var(--highlighter)" />
    </svg>
  );
}
