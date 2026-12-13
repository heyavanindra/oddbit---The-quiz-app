"use client";

import { useEffect, useRef, useState } from "react";
import {
  Braces,
  Compass,
  Flame,
  MapPin,
} from "lucide-react";
import { playChimeCorrect, playTapPop } from "@/lib/sound";
import {
  DieCutSticker,
  HatchedQuizSquircle,
  HighlighterStroke,
  InkArrow,
  type StickerKind,
} from "./stickers";
import "./landing.css";

interface SlotOption {
  label: string;
  sticker: StickerKind;
  verb?: string;
  prep?: string;
}

const SLOT_1: SlotOption[] = [
  { label: "map quiz", sticker: "map" },
  { label: "trivia deck", sticker: "deck" },
  { label: "pop quiz", sticker: "bolt" },
  { label: "geo trail", sticker: "compass" },
];

const SLOT_2: SlotOption[] = [
  { label: "JSON", sticker: "json" },
  { label: "one file", sticker: "file" },
  { label: "minutes", sticker: "clock" },
  { label: "your rules", sticker: "rules" },
];

const SLOT_3: SlotOption[] = [
  { label: "phones", sticker: "phone", verb: "built", prep: "for" },
  { label: "one link", sticker: "link", verb: "shared", prep: "with" },
  { label: "a map", sticker: "pin", verb: "explored", prep: "as" },
  { label: "seconds", sticker: "bolt", verb: "played", prep: "in" },
];

const ARC_TILES = [
  {
    id: "json",
    label: "JSON Quiz",
    Icon: Braces,
    bg: "linear-gradient(155deg, #F4F3EE 0%, #E7E5DD 100%)",
    fg: "#141210",
    y: 14,
    rot: -7,
    delay: 80,
  },
  {
    id: "trail",
    label: "Geo Trail",
    Icon: Compass,
    bg: "linear-gradient(155deg, #27252B 0%, #141210 100%)",
    fg: "#C5BDFF",
    y: 3,
    rot: 5,
    delay: 140,
  },
  // Center slot #3 is rendered as HatchedQuizSquircle ("yours")
  {
    id: "pin",
    label: "Pin Drop",
    Icon: MapPin,
    bg: "linear-gradient(155deg, #EA363F 0%, #B81D2B 100%)",
    fg: "#FFFFFF",
    y: 3,
    rot: -5,
    delay: 200,
  },
  {
    id: "streak",
    label: "Daily Sprint",
    Icon: Flame,
    bg: "linear-gradient(155deg, #FE9514 0%, #D97200 100%)",
    fg: "#FFFFFF",
    y: 14,
    rot: 7,
    delay: 260,
  },
];

function HighlighterPill({
  option,
  variant,
  swapKey,
  onSwap,
  ariaCategory,
}: {
  option: SlotOption;
  variant: 0 | 1 | 2;
  swapKey: number;
  onSwap: () => void;
  ariaCategory: string;
}) {
  return (
    <button
      type="button"
      onClick={onSwap}
      aria-label={`Swap ${ariaCategory}: currently ${option.label}. Tap to cycle.`}
      className="oddbit-pill group relative mx-[0.08em] inline-flex cursor-pointer items-center align-baseline font-bold text-highlighter-foreground select-none active:scale-[0.985] focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <HighlighterStroke variant={variant} />
      <span
        key={swapKey}
        className={`inline-flex items-center gap-[0.16em] ${swapKey > 0 ? "oddbit-word-swap" : ""}`}
      >
        <span
          className={`oddbit-pill-sticker inline-flex items-center ${swapKey > 0 ? "oddbit-sticker-hop" : ""}`}
        >
          <DieCutSticker kind={option.sticker} />
        </span>
        <span className="whitespace-nowrap">{option.label}</span>
      </span>
    </button>
  );
}

export function HeroSection() {
  const [idx1, setIdx1] = useState(0);
  const [idx2, setIdx2] = useState(0);
  const [idx3, setIdx3] = useState(0);
  const [swaps, setSwaps] = useState({ s1: 0, s2: 0, s3: 0 });
  const [userTapped, setUserTapped] = useState(false);

  const [codeInput, setCodeInput] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const interactedRef = useRef(false);

  // Silent auto-demo swaps shortly after the centerpiece finishes drawing
  // (teaches affordance without a tooltip; cancels immediately on user action)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const t1 = window.setTimeout(() => {
      if (interactedRef.current) return;
      setIdx1(1);
      setSwaps((s) => ({ ...s, s1: s.s1 + 1 }));
    }, 2250);

    const t2 = window.setTimeout(() => {
      if (interactedRef.current) return;
      setIdx1(0);
      setSwaps((s) => ({ ...s, s1: s.s1 + 1 }));
    }, 3100);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const cycle1 = () => {
    interactedRef.current = true;
    playTapPop();
    setUserTapped(true);
    setIdx1((i) => (i + 1) % SLOT_1.length);
    setSwaps((s) => ({ ...s, s1: s.s1 + 1 }));
  };

  const cycle2 = () => {
    interactedRef.current = true;
    playTapPop();
    setUserTapped(true);
    setIdx2((i) => (i + 1) % SLOT_2.length);
    setSwaps((s) => ({ ...s, s2: s.s2 + 1 }));
  };

  const cycle3 = () => {
    interactedRef.current = true;
    playTapPop();
    setUserTapped(true);
    setIdx3((i) => (i + 1) % SLOT_3.length);
    setSwaps((s) => ({ ...s, s3: s.s3 + 1 }));
  };

  const handleActionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playChimeCorrect();
    const trimmed = codeInput.trim();
    if (!trimmed) {
      document
        .getElementById("phone-demo")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSubmittedNotice(`Ready to load "${trimmed}" — quiz player coming next!`);
    window.setTimeout(() => setSubmittedNotice(null), 3200);
  };

  const cur1 = SLOT_1[idx1];
  const cur2 = SLOT_2[idx2];
  const cur3 = SLOT_3[idx3];

  const leftTiles = ARC_TILES.slice(0, 2);
  const rightTiles = ARC_TILES.slice(2);

  return (
    <section className="mx-auto flex w-full max-w-[920px] flex-col items-center px-4 pt-6 pb-12 text-center sm:px-8 sm:pt-12 sm:pb-16">
      {/* 5-slot Sticker Icon Arc (identical balanced silhouette on phones & desktop) */}
      <div className="relative mb-7 flex items-center justify-center gap-2.5 pt-6 sm:mb-9 sm:gap-3.5 sm:pt-8">
        {leftTiles.map((tile) => {
          const Icon = tile.Icon;
          return (
            <a
              key={tile.id}
              href="#phone-demo"
              aria-label={`Preview ${tile.label}`}
              style={
                {
                  "--tile-y": `${tile.y}px`,
                  "--tile-rot": `${tile.rot}deg`,
                  "--tile-delay": `${tile.delay}ms`,
                  boxShadow: "var(--shadow-tile)",
                } as React.CSSProperties
              }
              className="oddbit-arc-tile block size-[48px] shrink-0 rounded-[15px] border border-black/[0.04] bg-white p-[3.5px] sm:size-[54px] sm:rounded-[17px] sm:p-[4px]"
            >
              <span
                className="flex h-full w-full items-center justify-center rounded-[11px] sm:rounded-[13px]"
                style={{ background: tile.bg, color: tile.fg }}
              >
                <Icon className="size-[20px] sm:size-[22px]" strokeWidth={2} />
              </span>
            </a>
          );
        })}

        {/* Signature Hand-Drawn Centerpiece ("yours") */}
        <a
          href="#json-flow"
          aria-label="Create your own JSON quiz"
          className="group relative mx-1 inline-flex shrink-0 flex-col items-center focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:mx-2"
        >
          <span className="oddbit-yours-label pointer-events-none absolute -top-7 -left-10 flex items-end gap-0.5 sm:-top-8 sm:-left-12">
            <span className="inline-block -rotate-[8deg] text-[12px] font-bold tracking-[-0.01em] text-foreground sm:text-[13px]">
              yours
            </span>
            <InkArrow direction="right-down" className="h-[22px] w-[28px] translate-y-1.5 sm:h-[24px] sm:w-[32px]" />
          </span>
          <HatchedQuizSquircle className="size-[62px] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] sm:size-[72px]" />
        </a>

        {rightTiles.map((tile) => {
          const Icon = tile.Icon;
          return (
            <a
              key={tile.id}
              href="#phone-demo"
              aria-label={`Preview ${tile.label}`}
              style={
                {
                  "--tile-y": `${tile.y}px`,
                  "--tile-rot": `${tile.rot}deg`,
                  "--tile-delay": `${tile.delay}ms`,
                  boxShadow: "var(--shadow-tile)",
                } as React.CSSProperties
              }
              className="oddbit-arc-tile block size-[48px] shrink-0 rounded-[15px] border border-black/[0.04] bg-white p-[3.5px] sm:size-[54px] sm:rounded-[17px] sm:p-[4px]"
            >
              <span
                className="flex h-full w-full items-center justify-center rounded-[11px] sm:rounded-[13px]"
                style={{ background: tile.bg, color: tile.fg }}
              >
                <Icon className="size-[20px] sm:size-[22px]" strokeWidth={2} />
              </span>
            </a>
          );
        })}
      </div>

      {/* Interactive 3-Line Highlighter Headline */}
      <h1
        aria-live="polite"
        className="oddbit-hero-fade max-w-[820px] text-[27px] leading-[1.24] font-bold tracking-[-0.03em] sm:text-[48px] sm:leading-[1.16] md:text-[54px]"
      >
        <span className="block text-foreground">
          Share a{" "}
          <span className="inline-flex items-baseline whitespace-nowrap">
            <HighlighterPill
              option={cur1}
              variant={0}
              swapKey={swaps.s1}
              onSwap={cycle1}
              ariaCategory="quiz format"
            />
            <span>.</span>
          </span>
        </span>
        <span className="mt-1 block text-display-muted sm:mt-1.5">
          Written in clean{" "}
          <span className="inline-flex items-baseline whitespace-nowrap">
            <HighlighterPill
              option={cur2}
              variant={1}
              swapKey={swaps.s2}
              onSwap={cycle2}
              ariaCategory="authoring method"
            />
            <span>,</span>
          </span>
        </span>
        <span className="mt-1 block text-display-muted sm:mt-1.5">
          <span
            key={`v-${swaps.s3}`}
            className={swaps.s3 > 0 ? "oddbit-word-swap inline-block" : "inline-block"}
          >
            {cur3.verb}
          </span>{" "}
          on{" "}
          <span className="font-serif font-normal tracking-[-0.015em] text-foreground serif-dots-square">
            oddbit
          </span>{" "}
          <span
            key={`p-${swaps.s3}`}
            className={swaps.s3 > 0 ? "oddbit-word-swap inline-block" : "inline-block"}
          >
            {cur3.prep}
          </span>{" "}
          <span className="inline-flex items-baseline whitespace-nowrap">
            <HighlighterPill
              option={cur3}
              variant={2}
              swapKey={swaps.s3}
              onSwap={cycle3}
              ariaCategory="experience"
            />
            <span>.</span>
          </span>
        </span>
      </h1>

      {/* Offset micro-hint with hand-drawn indigo arrow */}
      <div className="mt-3 flex w-full max-w-[520px] items-center justify-center sm:mt-4 sm:justify-end sm:pr-6">
        <p
          key={userTapped ? "keep-going" : "tap-hint"}
          className="oddbit-word-swap inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground sm:text-[13px]"
        >
          <span>
            {userTapped
              ? "Every combination still reads. Keep going."
              : "Tap a highlighted word to swap it."}
          </span>
          <InkArrow direction="up-right" className="h-[18px] w-[22px] -translate-y-0.5" />
        </p>
      </div>

      {/* Editorial Subcopy */}
      <p className="oddbit-hero-fade mt-6 max-w-[520px] text-[15px] leading-[1.6] text-muted-foreground sm:mt-7 sm:text-[16.5px]">
        Drop a single{" "}
        <a
          href="#json-flow"
          className="border-b-[1.5px] border-dashed border-border-dashed pb-[1px] font-semibold text-foreground transition-colors hover:border-foreground"
        >
          JSON file
        </a>{" "}
        to build a playful quiz or{" "}
        <span className="inline-flex items-center gap-1 align-baseline font-semibold text-foreground">
          <DieCutSticker kind="map" className="size-[19px] -translate-y-[1px]" />
          interactive map
        </span>
        , then share one link anywhere. Fast, quiet, and crafted specifically
        for phone screens.
      </p>

      {/* Unified Capsule Action Bar */}
      <form
        onSubmit={handleActionSubmit}
        className="oddbit-hero-fade mt-7 w-full max-w-[420px] sm:mt-8"
      >
        <div
          style={{ boxShadow: "var(--shadow-capsule)" }}
          className="flex h-[54px] w-full items-center gap-2 rounded-full border border-border bg-card p-[5px] pl-4 transition-all focus-within:border-foreground/35 focus-within:ring-4 focus-within:ring-ink-accent/15 sm:pl-5"
        >
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Paste quiz code or link..."
            aria-label="Quiz code or link"
            className="min-w-0 flex-1 bg-transparent text-[16px] text-foreground placeholder:text-placeholder outline-none sm:text-[15px]"
          />
          <button
            type="submit"
            className="inline-flex h-[42px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary px-5 text-[14px] font-semibold whitespace-nowrap text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-[0.97]"
          >
            {codeInput.trim() ? "Open quiz" : "See it live"}
          </button>
        </div>

        {/* Incentive / micro-caption */}
        <p className="mt-3.5 flex items-center justify-center gap-1.5 text-[12.5px] text-muted-foreground">
          <DieCutSticker kind="tag" className="size-[16px] shrink-0" />
          <span>
            {submittedNotice ?? (
              <>
                Zero sign-up · JSON-powered · built for{" "}
                <span className="font-medium text-foreground">390px thumbs</span>
              </>
            )}
          </span>
        </p>
      </form>
    </section>
  );
}
