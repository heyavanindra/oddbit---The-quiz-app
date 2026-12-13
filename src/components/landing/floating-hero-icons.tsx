"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import { Link } from "next-view-transitions";
import {
  motion,
  useAnimationFrame,
  useReducedMotion,
  type MotionValue,
} from "motion/react";
import { Compass, Flame, Globe2, MapPin, type LucideIcon } from "lucide-react";
import { playTapPop, playTickSoft } from "@/lib/sound";
import {
  HatchedQuizSquircle,
  InkArrow,
  type InkArrowDirection,
} from "./stickers";
import {
  applyElasticPull,
  buildSmoothRopePath,
  createRopeState,
  impulseCharm,
  releaseDraggedCharm,
  stepRopePhysics,
  type RopeState,
} from "./verlet-thread";

type ViewportTier = "base" | "md" | "lg";

const TIER_RANK: Record<ViewportTier, number> = {
  base: 0,
  md: 1,
  lg: 2,
};

interface HangingPointer {
  text: string;
  direction: InkArrowDirection;
  offsetClass: string;
  textClass: string;
  arrowClass: string;
  arrowFirst?: boolean;
  delay: number;
}

interface HangingBase {
  id: string;
  label: string;
  href: string;
  ariaLabel: string;
  /** Minimum viewport tier where this charm mounts & simulates (avoids off-breakpoint mobile work) */
  minTier: ViewportTier;
  /** Distinct horizontal lane so threads never cross tiles or pointers */
  laneClass: string;
  /** Resting thread length in px from the top gallery rail to the eyelet */
  threadLength: number;
  sizeClass: string;
  restTilt: number;
  gravity: number;
  damping: number;
  breezeAmp: number;
  breezeSpeed: number;
  breezePhase: number;
  initialSwingDir: 1 | -1;
  entryDelay: number;
  pointer?: HangingPointer;
}

interface HangingIconTile extends HangingBase {
  kind: "tile";
  Icon: LucideIcon;
  surfaceClass: string;
}

interface HangingSquircle extends HangingBase {
  kind: "squircle";
}

interface HangingScoreTile extends HangingBase {
  kind: "score";
}

type HangingCharmItem = HangingIconTile | HangingSquircle | HangingScoreTile;

const HANGING_CHARMS: HangingCharmItem[] = [
  // Left Lane 1 (outermost) — Medium length (md+)
  {
    kind: "tile",
    id: "world-trivia",
    label: "World Trivia",
    href: "/quiz/quick-odd-bits",
    ariaLabel: "Play World Trivia quiz",
    minTier: "md",
    Icon: Globe2,
    surfaceClass:
      "bg-[#F4F8FC] text-[#141210] dark:bg-[#2B2D38] dark:text-[#F7F6F2]",
    laneClass: "left-[6%] xl:left-[5.5%]",
    threadLength: 315,
    sizeClass: "size-[54px] xl:size-[58px]",
    restTilt: -4,
    gravity: 2150,
    damping: 0.9935,
    breezeAmp: 1.05,
    breezeSpeed: 0.85,
    breezePhase: 1.1,
    initialSwingDir: 1,
    entryDelay: 0.22,
  },
  // Left Lane 3 (inner) — Upper-left short charm (mobile & desktop)
  {
    kind: "tile",
    id: "pin-drop",
    label: "Pin Drop",
    href: "/quiz/india-landmarks",
    ariaLabel: "Play India Pin-Drop map quiz",
    minTier: "base",
    Icon: MapPin,
    surfaceClass: "bg-[#EA363F] text-white",
    laneClass: "left-[15%] sm:left-[15%] lg:left-[19%] xl:left-[19.5%]",
    threadLength: 102,
    sizeClass: "size-[52px] sm:size-[58px] lg:size-[62px]",
    restTilt: -5,
    gravity: 2350,
    damping: 0.9928,
    breezeAmp: 1.25,
    breezeSpeed: 1.15,
    breezePhase: 0.2,
    initialSwingDir: -1,
    entryDelay: 0.08,
    pointer: {
      text: "drop a pin on the map",
      direction: "left-down",
      offsetClass: "hidden md:block -top-3 left-[44px] lg:left-[46px]",
      textClass: "w-[108px] text-left rotate-[3deg]",
      arrowClass: "h-[22px] w-[30px] translate-y-2.5",
      arrowFirst: true,
      delay: 0.85,
    },
  },
  // Left Lane 2 (middle) — Deep lower-left long charm (lg+)
  {
    kind: "tile",
    id: "india-atlas",
    label: "India Atlas",
    href: "/quiz/india-atlas",
    ariaLabel: "Play India Atlas Mix quiz",
    minTier: "lg",
    Icon: Compass,
    surfaceClass: "bg-[#141210] text-[#C5BDFF] dark:bg-[#111217]",
    laneClass: "left-[12%] xl:left-[12.5%]",
    threadLength: 495,
    sizeClass: "size-[58px] xl:size-[62px]",
    restTilt: 4,
    gravity: 2050,
    damping: 0.9942,
    breezeAmp: 0.95,
    breezeSpeed: 0.68,
    breezePhase: 2.5,
    initialSwingDir: 1,
    entryDelay: 0.28,
  },
  // Right Lane 2 (middle) — Deep lower-right long charm (lg+)
  {
    kind: "tile",
    id: "quick-trivia",
    label: "Quick Trivia",
    href: "/quiz/quick-odd-bits",
    ariaLabel: "Play Quick Odd Bits trivia",
    minTier: "lg",
    Icon: Flame,
    surfaceClass: "bg-[#FE9514] text-white",
    laneClass: "right-[11.5%] xl:right-[12.5%]",
    threadLength: 475,
    sizeClass: "size-[58px] xl:size-[62px]",
    restTilt: -4,
    gravity: 2080,
    damping: 0.994,
    breezeAmp: 0.98,
    breezeSpeed: 0.72,
    breezePhase: 4.1,
    initialSwingDir: -1,
    entryDelay: 0.34,
    pointer: {
      text: "fast 1-min trivia",
      direction: "up-right",
      offsetClass: "top-[32px] -left-[164px]",
      textClass: "w-[104px] text-right -rotate-[3deg]",
      arrowClass: "h-[20px] w-[24px] -translate-y-1.5",
      delay: 1.08,
    },
  },
  // Right Lane 3 (inner) — Upper-right centerpiece (mobile & desktop)
  {
    kind: "squircle",
    id: "all-quizzes",
    label: "All Quizzes",
    href: "/quiz",
    ariaLabel: "Browse all quizzes",
    minTier: "base",
    laneClass: "right-[15%] sm:right-[15%] lg:right-[18.5%] xl:right-[19.5%]",
    threadLength: 82,
    sizeClass: "size-[62px] sm:size-[70px] lg:size-[76px]",
    restTilt: 3,
    gravity: 2400,
    damping: 0.9925,
    breezeAmp: 1.3,
    breezeSpeed: 1.2,
    breezePhase: 3.0,
    initialSwingDir: 1,
    entryDelay: 0.14,
    pointer: {
      text: "click here to play a quiz",
      direction: "right-down",
      offsetClass: "-top-2 -left-[162px] sm:-left-[182px]",
      textClass: "w-[98px] sm:w-[112px] text-right -rotate-[4deg]",
      arrowClass: "h-[22px] w-[30px] translate-y-2.5",
      delay: 0.94,
    },
  },
  // Right Lane 1 (outermost) — Medium length (md+)
  {
    kind: "score",
    id: "share-score",
    label: "Atlas Mix",
    href: "/quiz/india-atlas",
    ariaLabel: "Play India Atlas Mix quiz",
    minTier: "md",
    laneClass: "right-[6%] xl:right-[5.5%]",
    threadLength: 280,
    sizeClass: "size-[54px] xl:size-[58px]",
    restTilt: 4,
    gravity: 2200,
    damping: 0.9935,
    breezeAmp: 1.1,
    breezeSpeed: 0.9,
    breezePhase: 5.2,
    initialSwingDir: -1,
    entryDelay: 0.19,
  },
];

const DRAG_THRESHOLD_PX = 6;

function useViewportTier(): ViewportTier {
  const [tier, setTier] = useState<ViewportTier>("base");

  useEffect(() => {
    const lgQuery = window.matchMedia("(min-width: 1024px)");
    const mdQuery = window.matchMedia("(min-width: 768px)");

    const update = () => {
      if (lgQuery.matches) setTier("lg");
      else if (mdQuery.matches) setTier("md");
      else setTier("base");
    };

    update();
    lgQuery.addEventListener("change", update);
    mdQuery.addEventListener("change", update);
    return () => {
      lgQuery.removeEventListener("change", update);
      mdQuery.removeEventListener("change", update);
    };
  }, []);

  return tier;
}

function HangingPointerCallout({
  pointer,
  threadLength,
  reducedMotion,
}: {
  pointer: HangingPointer;
  threadLength: number;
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
    <div
      style={{ top: threadLength }}
      className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2"
    >
      <motion.span
        aria-hidden
        initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.3,
          delay: pointer.delay - 0.08,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={`pointer-events-none absolute w-max select-none ${pointer.offsetClass}`}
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
    </div>
  );
}

interface CharmRegistryEntry {
  item: HangingCharmItem;
  state: RopeState;
  syncDom: () => void;
}

function HangingCharm({
  item,
  reducedMotion,
  registryRef,
}: {
  item: HangingCharmItem;
  reducedMotion: boolean;
  registryRef: RefObject<Map<string, CharmRegistryEntry>>;
}) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const charmHostRef = useRef<HTMLDivElement>(null);

  const lastPathRef = useRef("");
  const isReadyRef = useRef(false);

  // Pointer tracking — caches anchor origin once on pointerdown (zero layout reflow during drag)
  const dragMetaRef = useRef({
    active: false,
    pointerId: -1,
    originX: 0,
    originY: 0,
    startClientX: 0,
    startClientY: 0,
    movedBeyondThreshold: false,
    lastLocalX: 0,
    lastLocalY: 0,
    lastMoveTime: 0,
    suppressNextClick: false,
  });

  const ropeRef = useRef<RopeState | null>(null);
  if (!ropeRef.current) {
    ropeRef.current = createRopeState(item, reducedMotion);
  }

  // Paint Verlet rope & charm transform straight to DOM (single SVG path, zero React re-renders)
  const syncDom = () => {
    const state = ropeRef.current;
    if (!state) return;

    const d = buildSmoothRopePath(state.nodes);
    const tip = state.nodes[state.nodes.length - 1];

    if (d !== lastPathRef.current) {
      lastPathRef.current = d;
      if (pathRef.current) pathRef.current.setAttribute("d", d);
    }

    const host = charmHostRef.current;
    if (host) {
      const tx = Math.round(tip.x * 10) / 10;
      const ty = Math.round(tip.y * 10) / 10;
      const rot = Math.round(state.charmAngle * 10) / 10;
      const twist = Math.round(state.twistY * 10) / 10;

      // Skip 3D perspective re-projection when twist is near zero
      host.style.transform =
        Math.abs(twist) > 0.35
          ? `translate3d(${tx}px,${ty}px,0) translateX(-50%) rotate(${rot}deg) perspective(680px) rotateY(${twist}deg)`
          : `translate3d(${tx}px,${ty}px,0) translateX(-50%) rotate(${rot}deg)`;

      if (!isReadyRef.current) {
        isReadyRef.current = true;
        host.setAttribute("data-ready", "true");
      }
    }
  };

  // Register with parent's single shared rAF simulation loop
  useEffect(() => {
    const state = ropeRef.current;
    if (!state) return;

    if (reducedMotion) {
      const restState = createRopeState(item, true);
      ropeRef.current = restState;
      lastPathRef.current = "";
      syncDom();
      return;
    }

    syncDom();
    const map = registryRef.current;
    map.set(item.id, { item, state, syncDom });

    const timer = window.setTimeout(() => {
      if (ropeRef.current) {
        ropeRef.current.dropped = true;
      }
    }, item.entryDelay * 1000);

    return () => {
      window.clearTimeout(timer);
      map.delete(item.id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, reducedMotion, registryRef]);

  // Hover brush (desktop fine pointer only)
  const handlePointerEnter = (e: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== "mouse") return;
    const state = ropeRef.current;
    if (!state || !state.dropped || state.dragging) return;

    const hostRect = charmHostRef.current?.getBoundingClientRect();
    if (!hostRect) return;
    const enteredFromLeft = e.clientX < hostRect.left + hostRect.width / 2;
    const pushDir = enteredFromLeft ? 1 : -1;
    impulseCharm(state, pushDir * 240, -35);
  };

  // Grab to tug, lift into catenary sag, or throw
  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.button > 0) return;
    const state = ropeRef.current;
    if (!state || !state.dropped) return;

    const rect = anchorRef.current?.getBoundingClientRect();
    const meta = dragMetaRef.current;
    meta.active = true;
    meta.pointerId = e.pointerId;
    meta.originX = rect ? rect.left + rect.width / 2 : e.clientX;
    meta.originY = rect ? rect.top : 0;
    meta.startClientX = e.clientX;
    meta.startClientY = e.clientY;
    meta.movedBeyondThreshold = false;
    meta.suppressNextClick = false;
    meta.lastMoveTime = performance.now();

    const tip = state.nodes[state.nodes.length - 1];
    meta.lastLocalX = tip.x;
    meta.lastLocalY = tip.y;

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const meta = dragMetaRef.current;
    const state = ropeRef.current;
    if (!meta.active || meta.pointerId !== e.pointerId || !state) return;

    const moved = Math.hypot(
      e.clientX - meta.startClientX,
      e.clientY - meta.startClientY
    );

    if (!meta.movedBeyondThreshold && moved >= DRAG_THRESHOLD_PX) {
      meta.movedBeyondThreshold = true;
      meta.suppressNextClick = true;
      state.dragging = true;
      anchorRef.current?.setAttribute("data-dragging", "true");
      charmHostRef.current?.setAttribute("data-dragging", "true");
      playTickSoft();
    }

    if (!meta.movedBeyondThreshold) return;

    // Pure math against cached origin — zero getBoundingClientRect() during drag!
    const pulled = applyElasticPull(
      e.clientX - meta.originX,
      e.clientY - 26 - meta.originY,
      item.threadLength
    );

    const now = performance.now();
    const dt = Math.max(0.004, (now - meta.lastMoveTime) / 1000);
    const instVx = (pulled.x - meta.lastLocalX) / dt;
    const instVy = (pulled.y - meta.lastLocalY) / dt;

    state.throwVx = state.throwVx * 0.55 + instVx * 0.45;
    state.throwVy = state.throwVy * 0.55 + instVy * 0.45;
    state.dragX = pulled.x;
    state.dragY = pulled.y;

    meta.lastLocalX = pulled.x;
    meta.lastLocalY = pulled.y;
    meta.lastMoveTime = now;
  };

  const finishDrag = (e: PointerEvent<HTMLDivElement>) => {
    const meta = dragMetaRef.current;
    const state = ropeRef.current;
    if (!meta.active || meta.pointerId !== e.pointerId) return;

    meta.active = false;
    meta.pointerId = -1;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (state && state.dragging) {
      releaseDraggedCharm(state);
      anchorRef.current?.removeAttribute("data-dragging");
      charmHostRef.current?.removeAttribute("data-dragging");
    }
  };

  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (dragMetaRef.current.suppressNextClick) {
      e.preventDefault();
      dragMetaRef.current.suppressNextClick = false;
      return;
    }
    playTapPop();
  };

  return (
    <motion.div
      ref={anchorRef}
      initial={reducedMotion ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={
        reducedMotion
          ? { duration: 0.25, delay: item.entryDelay }
          : undefined
      }
      className={`pointer-events-none absolute top-0 z-20 data-[dragging=true]:z-40 ${item.laneClass}`}
    >
      {/* Crisp ceiling ink anchor right under the top hairline rail */}
      <span
        aria-hidden
        className="absolute top-0 left-1/2 z-30 h-[5px] w-[9px] -translate-x-1/2 rounded-b-full bg-foreground"
      />

      {/* Steady hand-drawn ink pointer (stays calm while charm swings/drags) */}
      {item.pointer && (
        <HangingPointerCallout
          pointer={item.pointer}
          threadLength={item.threadLength}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Hanging charm pivoted at (0, 0) — exact center of its half-embedded eyelet ring */}
      <div
        ref={charmHostRef}
        onPointerEnter={handlePointerEnter}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        style={{ transformOrigin: "50% 0px" }}
        className="pointer-events-auto group absolute top-0 left-1/2 z-10 flex cursor-grab touch-none flex-col items-center opacity-0 select-none will-change-transform data-[dragging=true]:cursor-grabbing data-[ready=true]:opacity-100"
      >
        {/* Half-embedded eyelet ring centered right on the tile's top edge (y = 0) */}
        <span
          aria-hidden
          className="pointer-events-none absolute top-0 left-1/2 z-20 size-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.6px] border-foreground bg-background"
        />

        {/* Hover tooltip only for quiet charms on desktop fine pointers */}
        {!item.pointer && (
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-8 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background opacity-0 shadow-sm transition-[opacity,transform] duration-150 group-data-[dragging=true]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
          >
            {item.label}
          </span>
        )}

        <div
          className={`transition-transform duration-150 ease-out active:scale-[0.96] group-data-[dragging=true]:scale-[1.06] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.05] ${
            item.kind === "squircle" ? "-mt-[10px]" : ""
          } ${item.sizeClass}`}
        >
          {item.kind === "squircle" ? (
            <Link
              href={item.href}
              draggable={false}
              aria-label={item.ariaLabel}
              onClick={handleLinkClick}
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
                draggable={false}
                aria-label={item.ariaLabel}
                onClick={handleLinkClick}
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
                draggable={false}
                aria-label={item.ariaLabel}
                onClick={handleLinkClick}
                className={`flex size-full items-center justify-center rounded-[11px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:rounded-[13px] ${item.surfaceClass}`}
              >
                <item.Icon className="size-[44%]" strokeWidth={2} />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Bold sketchbook ink rope drawn ON TOP (z-20) so it threads cleanly into the eyelet center */}
      <svg
        width="1"
        height="1"
        viewBox="0 0 1 1"
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 z-20 overflow-visible text-foreground"
      >
        <path
          ref={pathRef}
          d={`M0 0L0 ${item.threadLength}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </motion.div>
  );
}

export function FloatingHeroIcons({
  pointerX,
}: {
  pointerX: MotionValue<number>;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const tier = useViewportTier();

  const navRef = useRef<HTMLElement>(null);
  const inViewRef = useRef(true);
  const registryRef = useRef<Map<string, CharmRegistryEntry>>(new Map());

  // Pause Verlet simulation automatically when the hero scrolls out of view
  useEffect(() => {
    const el = navRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        inViewRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Single shared rAF loop stepping ONLY currently visible charms while in viewport
  useAnimationFrame((timeMs, deltaMs) => {
    if (reducedMotion || !inViewRef.current) return;
    const dtSec = deltaMs / 1000;
    const timeSec = timeMs / 1000;
    const breeze = pointerX.get();

    registryRef.current.forEach(({ item, state, syncDom }) => {
      if (!state.dropped) return;
      stepRopePhysics(state, item, dtSec, timeSec, breeze);
      syncDom();
    });
  });

  const visibleCharms = HANGING_CHARMS.filter(
    (item) => TIER_RANK[item.minTier] <= TIER_RANK[tier]
  );

  return (
    <nav
      ref={navRef}
      aria-label="Featured quizzes"
      className="pointer-events-none absolute inset-0"
    >
      {visibleCharms.map((item) => (
        <HangingCharm
          key={item.id}
          item={item}
          reducedMotion={reducedMotion}
          registryRef={registryRef}
        />
      ))}
    </nav>
  );
}
