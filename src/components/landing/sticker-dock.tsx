"use client";

import { useRef } from "react";
import { Link } from "next-view-transitions";
import { motion } from "motion/react";
import { Compass, Flame, Globe2, MapPin } from "lucide-react";
import { HatchedQuizSquircle, InkArrow } from "./stickers";
import "./dock.css";

const MAX_OFFSET_PX = 5;

function scaleRange(
  value: number,
  from: [number, number],
  to: [number, number]
) {
  const ratio = (value - from[0]) / (from[1] - from[0]);
  const clamped = Math.max(0, Math.min(1, ratio));
  return to[0] + clamped * (to[1] - to[0]);
}

type DockTile =
  | {
      kind: "tile";
      id: string;
      label: string;
      href: string;
      Icon: typeof Globe2;
      bg: string;
      fg: string;
      arcY: number;
      tilt: number;
    }
  | {
      kind: "play";
      id: "play";
      label: string;
      href: string;
    };

const DOCK_ITEMS: DockTile[] = [
  {
    kind: "tile",
    id: "world",
    label: "World Trivia",
    href: "/quiz/quick-odd-bits",
    Icon: Globe2,
    bg: "linear-gradient(155deg, #F4F3EE 0%, #E7E5DD 100%)",
    fg: "#141210",
    arcY: 12,
    tilt: -7,
  },
  {
    kind: "tile",
    id: "trail",
    label: "India Atlas",
    href: "/quiz/india-atlas",
    Icon: Compass,
    bg: "linear-gradient(155deg, #27252B 0%, #141210 100%)",
    fg: "#C5BDFF",
    arcY: 3,
    tilt: 5,
  },
  {
    kind: "play",
    id: "play",
    label: "All Quizzes",
    href: "/quiz",
  },
  {
    kind: "tile",
    id: "pin",
    label: "Pin Drop",
    href: "/quiz/india-landmarks",
    Icon: MapPin,
    bg: "linear-gradient(155deg, #EA363F 0%, #B81D2B 100%)",
    fg: "#FFFFFF",
    arcY: 3,
    tilt: -5,
  },
  {
    kind: "tile",
    id: "streak",
    label: "Quick Trivia",
    href: "/quiz/quick-odd-bits",
    Icon: Flame,
    bg: "linear-gradient(155deg, #FE9514 0%, #D97200 100%)",
    fg: "#FFFFFF",
    arcY: 12,
    tilt: 7,
  },
];

export function StickerDock() {
  const dockRef = useRef<HTMLUListElement>(null);

  const handleIconMove = (e: React.MouseEvent<HTMLLIElement>) => {
    if (!dockRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cursorRatio = (e.clientX - rect.left) / rect.width;
    const offset = scaleRange(
      cursorRatio,
      [0, 1],
      [-MAX_OFFSET_PX, MAX_OFFSET_PX]
    );

    dockRef.current.style.setProperty("--dock-offset-left", `${-offset}px`);
    dockRef.current.style.setProperty("--dock-offset-right", `${offset}px`);
  };

  const resetOffsets = () => {
    if (!dockRef.current) return;
    dockRef.current.style.setProperty("--dock-offset-left", "0px");
    dockRef.current.style.setProperty("--dock-offset-right", "0px");
  };

  return (
    <nav
      aria-label="Quiz formats"
      className="relative mb-6 flex h-[108px] items-end justify-center sm:mb-8 sm:h-[120px]"
    >
      <ul
        ref={dockRef}
        onMouseLeave={resetOffsets}
        className="group/dock flex list-none items-end justify-center p-0"
      >
        {DOCK_ITEMS.map((item, index) => {
          if (item.kind === "play") {
            return (
              <li
                key={item.id}
                onMouseMove={handleIconMove}
                className="oddbit-dock-item oddbit-dock-item--center group relative flex items-center justify-center p-1.5 sm:p-2"
              >
                {/* Floating "play" ink callout — inner span fades cleanly whenever any dock icon is hovered */}
                <motion.span
                  aria-hidden
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.28,
                    delay: 0.85,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="pointer-events-none absolute -top-6 -left-7 sm:-top-7 sm:-left-9"
                >
                  <span className="flex items-end gap-0.5 transition-opacity duration-150 group-hover/dock:opacity-0">
                    <span className="inline-block -rotate-[8deg] text-[12px] font-bold tracking-[-0.01em] text-foreground sm:text-[13px]">
                      play
                    </span>
                    <InkArrow
                      direction="right-down"
                      className="h-[22px] w-[28px] translate-y-1.5 sm:h-[24px] sm:w-[32px]"
                    />
                  </span>
                </motion.span>

                {/* Hover tooltip (Tailwind transition) */}
                <span className="pointer-events-none absolute -top-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background opacity-0 shadow-sm transition-all duration-150 group-hover:-translate-y-0.5 group-hover:opacity-100">
                  {item.label}
                </span>

                <Link
                  href={item.href}
                  aria-label="Browse all quizzes"
                  className="block size-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  <HatchedQuizSquircle className="size-full" />
                </Link>
              </li>
            );
          }

          const Icon = item.Icon;

          return (
            <li
              key={item.id}
              onMouseMove={handleIconMove}
              // Equal padding on all 4 sides keeps tiles 1:1 squares AND preserves continuous :hover
              className="oddbit-dock-item group relative flex items-center justify-center p-1.5 sm:p-2"
            >
              {/* Hover tooltip (Tailwind transition) */}
              <span className="pointer-events-none absolute -top-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background opacity-0 shadow-sm transition-all duration-150 group-hover:-translate-y-0.5 group-hover:opacity-100">
                {item.label}
              </span>

              <motion.div
                initial={{ opacity: 0, y: item.arcY + 12, scale: 0.84, rotate: item.tilt }}
                animate={{ opacity: 1, y: item.arcY, scale: 1, rotate: item.tilt }}
                transition={{
                  type: "spring",
                  stiffness: 360,
                  damping: 24,
                  delay: 0.06 + index * 0.06,
                }}
                style={{ boxShadow: "var(--shadow-tile)" }}
                className="size-full rounded-[15px] border border-black/[0.04] bg-white p-[3.5px] sm:rounded-[17px] sm:p-[4px]"
              >
                <Link
                  href={item.href}
                  aria-label={`Preview ${item.label}`}
                  className="flex size-full items-center justify-center rounded-[11px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:rounded-[13px]"
                  style={{ background: item.bg, color: item.fg }}
                >
                  <Icon className="size-[44%]" strokeWidth={2} />
                </Link>
              </motion.div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
