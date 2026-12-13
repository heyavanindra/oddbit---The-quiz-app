"use client";

import { Link } from "next-view-transitions";
import {
  motion,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Compass, Flame, Globe2, MapPin, type LucideIcon } from "lucide-react";
import { playTapPop } from "@/lib/sound";
import {
  HatchedQuizSquircle,
  InkArrow,
  type InkArrowDirection,
} from "./stickers";

interface FloatingPointer {
  text: string;
  direction: InkArrowDirection;
  positionClass: string;
  textClass: string;
  arrowClass: string;
  arrowFirst?: boolean;
  delay: number;
}

interface FloatingBase {
  id: string;
  label: string;
  href: string;
  ariaLabel: string;
  positionClass: string;
  sizeClass: string;
  tilt: number;
  depth: number;
  driftY: number;
  driftRotate: number;
  driftDuration: number;
  entryDelay: number;
  pointer?: FloatingPointer;
}

interface FloatingIconTile extends FloatingBase {
  kind: "tile";
  Icon: LucideIcon;
  surfaceClass: string;
}

interface FloatingSquircle extends FloatingBase {
  kind: "squircle";
}

interface FloatingScoreTile extends FloatingBase {
  kind: "score";
}

type FloatingHeroItem = FloatingIconTile | FloatingSquircle | FloatingScoreTile;

const FLOATING_ITEMS: FloatingHeroItem[] = [
  {
    kind: "tile",
    id: "pin-drop",
    label: "Pin Drop",
    href: "/quiz/india-landmarks",
    ariaLabel: "Play India Pin-Drop map quiz",
    Icon: MapPin,
    surfaceClass: "bg-[#EA363F] text-white",
    positionClass:
      "top-[11%] left-[8%] sm:top-[13%] sm:left-[10%] lg:top-[15%] lg:left-[9%]",
    sizeClass: "size-[52px] sm:size-[60px] lg:size-[64px]",
    tilt: -8,
    depth: 1.15,
    driftY: 7,
    driftRotate: 1.8,
    driftDuration: 5.8,
    entryDelay: 0.08,
    pointer: {
      text: "drop a pin on the map",
      direction: "left-down",
      positionClass: "hidden md:block -top-6 left-[54px] lg:left-[58px]",
      textClass: "w-[108px] text-left rotate-[3deg]",
      arrowClass: "h-[22px] w-[30px] translate-y-2.5",
      arrowFirst: true,
      delay: 0.78,
    },
  },
  {
    kind: "squircle",
    id: "all-quizzes",
    label: "All Quizzes",
    href: "/quiz",
    ariaLabel: "Browse all quizzes",
    positionClass:
      "top-[7%] right-[7%] sm:top-[10%] sm:right-[9%] lg:top-[11%] lg:right-[10%]",
    sizeClass: "size-[62px] sm:size-[72px] lg:size-[78px]",
    tilt: 5,
    depth: 1.25,
    driftY: 8,
    driftRotate: -1.6,
    driftDuration: 6.4,
    entryDelay: 0.14,
    pointer: {
      text: "click here to play a quiz",
      direction: "right-down",
      positionClass: "-top-5 -left-[132px] sm:-top-6 sm:-left-[148px]",
      textClass: "w-[98px] sm:w-[112px] text-right -rotate-[4deg]",
      arrowClass: "h-[22px] w-[30px] translate-y-2.5",
      delay: 0.9,
    },
  },
  {
    kind: "tile",
    id: "world-trivia",
    label: "World Trivia",
    href: "/quiz/quick-odd-bits",
    ariaLabel: "Play World Trivia quiz",
    Icon: Globe2,
    surfaceClass:
      "bg-[#F4F8FC] text-[#141210] dark:bg-[#2B2D38] dark:text-[#F7F6F2]",
    positionClass: "hidden lg:block top-[51%] left-[3%] xl:left-[4.5%]",
    sizeClass: "size-[56px] xl:size-[58px]",
    tilt: -6,
    depth: 1.45,
    driftY: 9,
    driftRotate: 2.1,
    driftDuration: 7.1,
    entryDelay: 0.22,
  },
  {
    kind: "score",
    id: "share-score",
    label: "Atlas Mix",
    href: "/quiz/india-atlas",
    ariaLabel: "Play India Atlas Mix quiz",
    positionClass: "hidden lg:block top-[42%] right-[3.5%] xl:right-[4.5%]",
    sizeClass: "size-[58px] xl:size-[60px]",
    tilt: 6,
    depth: 1.4,
    driftY: 8,
    driftRotate: -2,
    driftDuration: 6.7,
    entryDelay: 0.26,
  },
  {
    kind: "tile",
    id: "india-atlas",
    label: "India Atlas",
    href: "/quiz/india-atlas",
    ariaLabel: "Play India Atlas Mix quiz",
    Icon: Compass,
    surfaceClass: "bg-[#141210] text-[#C5BDFF] dark:bg-[#111217]",
    positionClass:
      "bottom-[8%] left-[10%] sm:bottom-[12%] sm:left-[12%] lg:bottom-[13%] lg:left-[15%]",
    sizeClass: "size-[52px] sm:size-[58px] lg:size-[62px]",
    tilt: 7,
    depth: 0.85,
    driftY: 6,
    driftRotate: -1.6,
    driftDuration: 6.2,
    entryDelay: 0.18,
  },
  {
    kind: "tile",
    id: "quick-trivia",
    label: "Quick Trivia",
    href: "/quiz/quick-odd-bits",
    ariaLabel: "Play Quick Odd Bits trivia",
    Icon: Flame,
    surfaceClass: "bg-[#FE9514] text-white",
    positionClass:
      "bottom-[12%] right-[9%] sm:bottom-[14%] sm:right-[11%] lg:bottom-[16%] lg:right-[13%]",
    sizeClass: "size-[52px] sm:size-[58px] lg:size-[62px]",
    tilt: -7,
    depth: 0.9,
    driftY: 7,
    driftRotate: 1.7,
    driftDuration: 5.5,
    entryDelay: 0.24,
    pointer: {
      text: "fast 1-min trivia",
      direction: "up-right",
      positionClass: "top-[28px] -left-[124px] sm:top-[34px] sm:-left-[136px]",
      textClass: "w-[94px] sm:w-[104px] text-right -rotate-[3deg]",
      arrowClass: "h-[20px] w-[24px] -translate-y-1.5",
      delay: 1.02,
    },
  },
];

const ENTRY_SPRING = {
  type: "spring" as const,
  stiffness: 290,
  damping: 22,
};

const HOVER_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 24,
};

function FloatingPointerCallout({
  pointer,
  reducedMotion,
}: {
  pointer: FloatingPointer;
  reducedMotion: boolean;
}) {
  const arrow = (
    <InkArrow
      direction={pointer.direction}
      delay={pointer.delay}
      className={pointer.arrowClass}
    />
  );

  const label = (
    <span
      className={`inline-block text-[11.5px] leading-[1.22] font-semibold tracking-[-0.015em] text-foreground/80 sm:text-[12.5px] ${pointer.textClass}`}
    >
      {pointer.text}
    </span>
  );

  return (
    <motion.span
      aria-hidden
      initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.3,
        delay: pointer.delay - 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`pointer-events-none absolute z-10 w-max select-none ${pointer.positionClass}`}
    >
      <span className="flex items-start gap-1">
        {pointer.arrowFirst ? (
          <>
            {arrow}
            {label}
          </>
        ) : (
          <>
            {label}
            {arrow}
          </>
        )}
      </span>
    </motion.span>
  );
}

function FloatingNode({
  item,
  pointerX,
  pointerY,
  reducedMotion,
}: {
  item: FloatingHeroItem;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  reducedMotion: boolean;
}) {
  // Depth-layered mouse parallax (disabled cleanly for reduced motion)
  const parallaxX = useTransform(pointerX, (v) =>
    reducedMotion ? 0 : v * item.depth * 18
  );
  const parallaxY = useTransform(pointerY, (v) =>
    reducedMotion ? 0 : v * item.depth * 14
  );

  return (
    <motion.div
      style={{ x: parallaxX, y: parallaxY }}
      className={`pointer-events-auto absolute z-20 ${item.positionClass}`}
    >
      {/* Staggered spring entrance */}
      <motion.div
        initial={
          reducedMotion
            ? { opacity: 1, scale: 1, y: 0 }
            : { opacity: 0, scale: 0.72, y: 18 }
        }
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ ...ENTRY_SPRING, delay: item.entryDelay }}
        className="relative"
      >
        {/* Optional tasteful hand-drawn ink pointer (kept steady while the tile hovers) */}
        {item.pointer && (
          <FloatingPointerCallout
            pointer={item.pointer}
            reducedMotion={reducedMotion}
          />
        )}

        {/* Slow, out-of-phase ambient float */}
        <motion.div
          animate={
            reducedMotion
              ? { y: 0, rotate: item.tilt }
              : {
                  y: [0, -item.driftY, 0],
                  rotate: [
                    item.tilt,
                    item.tilt + item.driftRotate,
                    item.tilt,
                  ],
                }
          }
          transition={
            reducedMotion
              ? { duration: 0 }
              : {
                  duration: item.driftDuration,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: item.entryDelay * 1.4,
                }
          }
        >
          {/* Snappy hover lift + straighten */}
          <motion.div
            whileHover={
              reducedMotion
                ? undefined
                : { scale: 1.1, y: -5, rotate: -item.tilt * 0.65 }
            }
            whileTap={{ scale: 0.95 }}
            transition={HOVER_SPRING}
            className={`group relative ${item.sizeClass}`}
          >
            {/* Hover tooltip only for quiet tiles without a permanent ink pointer */}
            {!item.pointer && (
              <span
                aria-hidden
                className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background opacity-0 shadow-sm transition-all duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
              >
                {item.label}
              </span>
            )}

            {item.kind === "squircle" ? (
              <Link
                href={item.href}
                aria-label={item.ariaLabel}
                onClick={() => playTapPop()}
                className="block size-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                <HatchedQuizSquircle className="size-full" />
              </Link>
            ) : item.kind === "score" ? (
              <div
                style={{ boxShadow: "var(--shadow-tile)" }}
                className="size-full rounded-[15px] border border-black/[0.06] bg-white p-[3.5px] sm:rounded-[17px] sm:p-[4px] dark:border-white/[0.12] dark:bg-[#23252E]"
              >
                <Link
                  href={item.href}
                  aria-label={item.ariaLabel}
                  onClick={() => playTapPop()}
                  className="relative flex size-full flex-col items-center justify-center rounded-[11px] bg-[#C5BDFF] text-[#141210] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:rounded-[13px]"
                >
                  <span className="text-[15px] leading-none font-bold tracking-[-0.03em] tabular-nums">
                    4/5
                  </span>
                  <span className="mt-1 flex items-center gap-[3px]">
                    <span className="size-[4.5px] rounded-full bg-[#141210]" />
                    <span className="size-[4.5px] rounded-full bg-[#141210]" />
                    <span className="size-[4.5px] rounded-full bg-[#141210]" />
                    <span className="size-[4.5px] rounded-full bg-[#141210]" />
                    <span className="size-[4.5px] rounded-full bg-[#141210]/25" />
                  </span>
                </Link>
              </div>
            ) : (
              <div
                style={{ boxShadow: "var(--shadow-tile)" }}
                className="size-full rounded-[15px] border border-black/[0.06] bg-white p-[3.5px] sm:rounded-[17px] sm:p-[4px] dark:border-white/[0.12] dark:bg-[#23252E]"
              >
                <Link
                  href={item.href}
                  aria-label={item.ariaLabel}
                  onClick={() => playTapPop()}
                  className={`flex size-full items-center justify-center rounded-[11px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:rounded-[13px] ${item.surfaceClass}`}
                >
                  <item.Icon className="size-[44%]" strokeWidth={2} />
                </Link>
              </div>
            )}
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function FloatingHeroIcons({
  pointerX,
  pointerY,
}: {
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
}) {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <nav
      aria-label="Featured quizzes"
      className="pointer-events-none absolute inset-0"
    >
      {FLOATING_ITEMS.map((item) => (
        <FloatingNode
          key={item.id}
          item={item}
          pointerX={pointerX}
          pointerY={pointerY}
          reducedMotion={reducedMotion}
        />
      ))}
    </nav>
  );
}
