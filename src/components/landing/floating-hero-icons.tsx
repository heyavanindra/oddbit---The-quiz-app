"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { motion, useAnimationFrame, useReducedMotion } from "motion/react";
import { HeroSticker, type HeroStickerKind } from "./hero-sticker";
import { HatchedQuizSquircle } from "./stickers";

type ViewportTier = "base" | "md" | "lg";

const TIER_RANK: Record<ViewportTier, number> = {
  base: 0,
  md: 1,
  lg: 2,
};

interface FloatingIconItem {
  kind: HeroStickerKind | "quiz";
  id: string;
  minTier: ViewportTier;
  positionClass: string;
  sizeClass: string;
  restTilt: number;
  mass: number;
  stiffness: number;
  damping: number;
  rotStiffness: number;
  rotDamping: number;
  ampX: number;
  ampY: number;
  freqX: number;
  freqY: number;
  phaseX: number;
  phaseY: number;
  bankFactor: number;
  initialVx: number;
  entryDelay: number;
}

const FLOATING_ICONS: FloatingIconItem[] = [
  // Upper-left primary anchor (mobile & desktop)
  {
    kind: "places",
    id: "map-places",
    minTier: "base",
    positionClass:
      "left-[12%] top-[24px] sm:left-[15%] sm:top-[42px] lg:left-[17%] lg:top-[76px]",
    sizeClass: "size-[60px] sm:size-[67px] lg:size-[72px]",
    restTilt: -5,
    mass: 1.05,
    stiffness: 6.4,
    damping: 2.8,
    rotStiffness: 12,
    rotDamping: 4.2,
    ampX: 6.5,
    ampY: 8.5,
    freqX: 0.72,
    freqY: 0.88,
    phaseX: 0.4,
    phaseY: 1.2,
    bankFactor: 0.75,
    initialVx: -8,
    entryDelay: 0.08,
  },
  // Upper-right centerpiece (mobile & desktop)
  {
    kind: "quiz",
    id: "start-quiz",
    minTier: "base",
    positionClass:
      "right-[12%] top-[18px] sm:right-[15%] sm:top-[36px] lg:right-[17%] lg:top-[64px]",
    sizeClass: "size-[62px] sm:size-[70px] lg:size-[76px]",
    restTilt: 3,
    mass: 1.25,
    stiffness: 5.8,
    damping: 2.9,
    rotStiffness: 11,
    rotDamping: 4.0,
    ampX: 7.0,
    ampY: 9.0,
    freqX: 0.64,
    freqY: 0.79,
    phaseX: 2.2,
    phaseY: 0.5,
    bankFactor: 0.7,
    initialVx: 9,
    entryDelay: 0.14,
  },
  // Mid-left outer accent (md+)
  {
    kind: "globe",
    id: "statements",
    minTier: "md",
    positionClass:
      "bottom-[10%] left-[5%] lg:top-[44%] lg:bottom-auto lg:left-[4%] xl:left-[5%]",
    sizeClass: "size-[63px] xl:size-[68px]",
    restTilt: -4,
    mass: 1.0,
    stiffness: 6.0,
    damping: 2.7,
    rotStiffness: 12.5,
    rotDamping: 4.3,
    ampX: 6.0,
    ampY: 8.0,
    freqX: 0.68,
    freqY: 0.84,
    phaseX: 1.3,
    phaseY: 2.8,
    bankFactor: 0.8,
    initialVx: 6,
    entryDelay: 0.2,
  },
  // Mid-right outer accent (md+)
  {
    kind: "pairs",
    id: "pairs",
    minTier: "md",
    positionClass:
      "right-[5%] bottom-[12%] lg:top-[40%] lg:right-[4%] lg:bottom-auto xl:right-[5%]",
    sizeClass: "size-[63px] xl:size-[68px]",
    restTilt: 4,
    mass: 1.0,
    stiffness: 6.2,
    damping: 2.75,
    rotStiffness: 12.5,
    rotDamping: 4.3,
    ampX: 6.2,
    ampY: 7.8,
    freqX: 0.74,
    freqY: 0.82,
    phaseX: 4.1,
    phaseY: 1.9,
    bankFactor: 0.8,
    initialVx: -7,
    entryDelay: 0.18,
  },
  // Lower-left deep accent (lg+)
  {
    kind: "atlas",
    id: "atlas",
    minTier: "lg",
    positionClass: "left-[11%] bottom-[72px] xl:left-[12%] xl:bottom-[84px]",
    sizeClass: "size-[66px] xl:size-[72px]",
    restTilt: 4,
    mass: 1.15,
    stiffness: 5.6,
    damping: 2.85,
    rotStiffness: 11.5,
    rotDamping: 4.1,
    ampX: 7.2,
    ampY: 8.6,
    freqX: 0.58,
    freqY: 0.76,
    phaseX: 3.1,
    phaseY: 4.4,
    bankFactor: 0.75,
    initialVx: 7,
    entryDelay: 0.24,
  },
  // Lower-right deep accent (lg+)
  {
    kind: "timed",
    id: "timed",
    minTier: "lg",
    positionClass: "right-[11%] bottom-[82px] xl:right-[12%] xl:bottom-[94px]",
    sizeClass: "size-[66px] xl:size-[72px]",
    restTilt: -4,
    mass: 1.15,
    stiffness: 5.7,
    damping: 2.85,
    rotStiffness: 11.5,
    rotDamping: 4.1,
    ampX: 7.0,
    ampY: 8.4,
    freqX: 0.61,
    freqY: 0.73,
    phaseX: 5.2,
    phaseY: 3.6,
    bankFactor: 0.75,
    initialVx: -7,
    entryDelay: 0.28,
  },
];

interface FloatState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  started: boolean;
}

function createFloatState(
  item: FloatingIconItem,
  reducedMotion: boolean,
): FloatState {
  if (reducedMotion) {
    return {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      angle: item.restTilt,
      vAngle: 0,
      started: true,
    };
  }

  return {
    x: 0,
    y: 12,
    vx: item.initialVx,
    vy: -18,
    angle: item.restTilt,
    vAngle: 0,
    started: false,
  };
}

function stepFloatPhysics(
  state: FloatState,
  item: FloatingIconItem,
  dtSec: number,
  timeSec: number,
) {
  const dt = Math.min(dtSec, 0.05);
  if (dt <= 0) return;

  const waveX =
    Math.sin(timeSec * item.freqX + item.phaseX) +
    0.45 * Math.sin(timeSec * item.freqX * 1.618 + item.phaseX * 1.7);
  const waveY =
    Math.cos(timeSec * item.freqY + item.phaseY) +
    0.45 * Math.cos(timeSec * item.freqY * 1.618 + item.phaseY * 1.3);

  const forceX = item.stiffness * item.ampX * waveX;
  const forceY = item.stiffness * item.ampY * waveY;

  const ax =
    (-item.stiffness * state.x - item.damping * state.vx + forceX) / item.mass;
  const ay =
    (-item.stiffness * state.y - item.damping * state.vy + forceY) / item.mass;

  state.vx += ax * dt;
  state.vy += ay * dt;
  state.x += state.vx * dt;
  state.y += state.vy * dt;

  const angAcc =
    -item.rotStiffness * (state.angle - item.restTilt) -
    item.rotDamping * state.vAngle +
    state.vx * item.bankFactor;
  state.vAngle += angAcc * dt;
  state.angle += state.vAngle * dt;
}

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

interface FloatRegistryEntry {
  item: FloatingIconItem;
  state: FloatState;
  syncDom: () => void;
}

function FloatingIcon({
  item,
  reducedMotion,
  registryRef,
}: {
  item: FloatingIconItem;
  reducedMotion: boolean;
  registryRef: RefObject<Map<string, FloatRegistryEntry>>;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const state = createFloatState(item, reducedMotion);

    function syncDom() {
      const host = hostRef.current;
      if (!host) return;

      const tx = Math.round(state.x * 10) / 10;
      const ty = Math.round(state.y * 10) / 10;
      const rot = Math.round(state.angle * 10) / 10;

      host.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)`;
    }

    syncDom();
    if (reducedMotion) return;

    const registry = registryRef.current;
    registry.set(item.id, { item, state, syncDom });
    const timer = window.setTimeout(() => {
      state.started = true;
    }, item.entryDelay * 1000);

    return () => {
      window.clearTimeout(timer);
      registry.delete(item.id);
    };
  }, [item, reducedMotion, registryRef]);

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={
        reducedMotion
          ? undefined
          : {
              duration: 0.35,
              delay: item.entryDelay,
              ease: [0.22, 1, 0.36, 1],
            }
      }
      className={`pointer-events-none absolute z-0 ${item.positionClass}`}
    >
      <div
        ref={hostRef}
        className={`pointer-events-none select-none will-change-transform ${item.sizeClass}`}
      >
        {item.kind === "quiz" ? (
          <HatchedQuizSquircle className="size-full" />
        ) : (
          <HeroSticker kind={item.kind} />
        )}
      </div>
    </motion.div>
  );
}

export function FloatingHeroIcons() {
  const reducedMotion = Boolean(useReducedMotion());
  const tier = useViewportTier();

  const containerRef = useRef<HTMLDivElement>(null);
  const inViewRef = useRef(true);
  const registryRef = useRef<Map<string, FloatRegistryEntry>>(new Map());

  // Pause physics simulation automatically when the hero scrolls out of view
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        inViewRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Single shared rAF loop stepping only currently visible floating icons
  useAnimationFrame((timeMs, deltaMs) => {
    if (reducedMotion || !inViewRef.current) return;
    const dtSec = deltaMs / 1000;
    const timeSec = timeMs / 1000;

    registryRef.current.forEach(({ item, state, syncDom }) => {
      if (!state.started) return;
      stepFloatPhysics(state, item, dtSec, timeSec);
      syncDom();
    });
  });

  const visibleIcons = FLOATING_ICONS.filter(
    (item) => TIER_RANK[item.minTier] <= TIER_RANK[tier],
  );

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
    >
      {visibleIcons.map((item) => (
        <FloatingIcon
          key={item.id}
          item={item}
          reducedMotion={reducedMotion}
          registryRef={registryRef}
        />
      ))}
    </div>
  );
}
