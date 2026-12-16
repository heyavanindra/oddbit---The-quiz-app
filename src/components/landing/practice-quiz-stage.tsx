"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bookmark,
  Check,
  Clock,
  ExternalLink,
  ListChecks,
  MapPin,
  Minus,
  RotateCcw,
  Rows3,
  X,
} from "lucide-react";
import { HighlighterOptionRow } from "@/features/quiz/components/highlighter-option-row";
import { playTapPop, playTickSoft } from "@/lib/sound-effects";
import {
  INDIA_SOI_PATH,
  INDIA_SOI_VIEWBOX,
  projectIndiaPoint,
} from "./india-soi-outline";

type DemoTabId = "map" | "statements" | "pairs";

interface DemoQuestion {
  id: DemoTabId;
  tabLabel: string;
  qNumber: number;
  topic: string;
  question: string;
  latitude?: number;
  longitude?: number;
  statements?: string[];
  pairs?: Array<{ left: string; right: string }>;
  options: Array<{ id: string; label: string }>;
  correctId: string;
  explanation: string;
  sourceLabel: string;
}

const DEMO_QUESTIONS: DemoQuestion[] = [
  {
    id: "map",
    tabLabel: "Map",
    qNumber: 9,
    topic: "National Parks",
    question: "Which protected area is marked on the map?",
    latitude: 26.58,
    longitude: 93.17,
    options: [
      { id: "A", label: "Kaziranga" },
      { id: "B", label: "Keibul Lamjao" },
      { id: "C", label: "Corbett" },
      { id: "D", label: "Gir" },
    ],
    correctId: "A",
    explanation: "Kaziranga lies along the Brahmaputra floodplains in Assam.",
    sourceLabel: "Source",
  },
  {
    id: "statements",
    tabLabel: "Statements",
    qNumber: 1,
    topic: "Wetlands",
    question:
      "Consider the following statements. Which of them is/are correct?",
    statements: [
      "Chilika Lake is a brackish water lagoon on the east coast.",
      "Loktak Lake is known for floating phumdis in Manipur.",
    ],
    options: [
      { id: "A", label: "1 only" },
      { id: "B", label: "2 only" },
      { id: "C", label: "Both 1 and 2" },
      { id: "D", label: "Neither 1 nor 2" },
    ],
    correctId: "C",
    explanation:
      "Both Chilika (Odisha) and Loktak (Manipur) are Ramsar wetlands.",
    sourceLabel: "Source",
  },
  {
    id: "pairs",
    tabLabel: "Pairs",
    qNumber: 3,
    topic: "Mountain Passes",
    question:
      "How many of the following pairs (Pass : Region) are correctly matched?",
    pairs: [
      { left: "Nathu La", right: "Sikkim" },
      { left: "Zoji La", right: "Ladakh" },
      { left: "Palghat Gap", right: "Rajasthan" },
    ],
    options: [
      { id: "A", label: "Only one" },
      { id: "B", label: "Only two" },
      { id: "C", label: "All three" },
      { id: "D", label: "None" },
    ],
    correctId: "B",
    explanation:
      "Palghat Gap lies in the Western Ghats between Kerala and Tamil Nadu.",
    sourceLabel: "Source",
  },
];

const PANEL_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function PracticeQuizStage() {
  const reducedMotion = Boolean(useReducedMotion());
  const [activeTab, setActiveTab] = useState<DemoTabId>("map");
  const [selections, setSelections] = useState<
    Record<DemoTabId, string | null>
  >({
    map: "A",
    statements: null,
    pairs: null,
  });
  const [marked, setMarked] = useState<Record<DemoTabId, boolean>>({
    map: false,
    statements: true,
    pairs: false,
  });
  const [submitted, setSubmitted] = useState(false);

  const current =
    DEMO_QUESTIONS.find((q) => q.id === activeTab) ?? DEMO_QUESTIONS[0];
  const selectedId = selections[activeTab];
  const isMarked = marked[activeTab];

  // Compute live exact preview marks across the 3 interactive demo questions
  const summary = DEMO_QUESTIONS.reduce(
    (acc, q) => {
      const picked = selections[q.id];
      if (!picked) acc.skipped += 1;
      else if (picked === q.correctId) acc.correct += 1;
      else acc.wrong += 1;
      return acc;
    },
    { correct: 0, wrong: 0, skipped: 0 },
  );
  const exactMarks =
    Math.round(((summary.correct * 6 - summary.wrong * 2) / 3) * 100) / 100;
  const formattedMarks = Number.isInteger(exactMarks)
    ? String(exactMarks)
    : exactMarks.toFixed(2);

  const handleSelect = (optionId: string) => {
    if (submitted) return;
    playTickSoft();
    setSelections((prev) => ({ ...prev, [activeTab]: optionId }));
  };

  const handleToggleMark = () => {
    if (submitted) return;
    playTickSoft();
    setMarked((prev) => ({ ...prev, [activeTab]: !prev[activeTab] }));
  };

  const handleToggleSubmit = () => {
    playTapPop();
    setSubmitted((prev) => !prev);
  };

  const mapPoint =
    current.latitude !== undefined && current.longitude !== undefined
      ? projectIndiaPoint(current.latitude, current.longitude)
      : null;

  return (
    <section
      aria-label="Interactive quiz preview"
      className="mx-auto w-full max-w-[1040px] px-4 py-12 sm:px-8 sm:py-16"
    >
      {/* Section Heading — plain, specific, zero fluff */}
      <div className="mx-auto max-w-[600px] text-center">
        <h2 className="text-[24px] leading-[1.2] font-bold tracking-[-0.03em] text-foreground sm:text-[32px]">
          Three question types. One clean paper.
        </h2>
        <p className="mt-2.5 text-[15px] leading-[1.6] text-muted-foreground sm:text-[16px]">
          Switch formats below, mark an option, and preview how your answers are
          graded when you submit.
        </p>

        {/* Format switcher pill group */}
        <div
          role="tablist"
          aria-label="Preview question type"
          className="mt-6 inline-flex items-center gap-1 rounded-full border border-border bg-card p-1 shadow-[var(--shadow-capsule)]"
        >
          {DEMO_QUESTIONS.map((q) => {
            const active = q.id === activeTab;
            const Icon =
              q.id === "map"
                ? MapPin
                : q.id === "statements"
                  ? Rows3
                  : ListChecks;
            return (
              <button
                key={q.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  playTickSoft();
                  setActiveTab(q.id);
                }}
                className={`relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="stageshow-demo-tab"
                    transition={{ type: "spring", stiffness: 480, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-highlighter"
                  />
                )}
                <Icon className="relative z-10 size-3.5" strokeWidth={2.2} />
                <span className="relative z-10">{q.tabLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stageshow Composition: Cropped product window + straddling score satellite */}
      <div className="relative mt-8 lg:pr-14">
        {/* Main Faux Product Window (pinned bottom-bleed feel, real chrome, interactive) */}
        <div
          style={{ boxShadow: "var(--shadow-capsule)" }}
          className="relative overflow-hidden rounded-[24px] border border-border bg-card"
        >
          {/* Quiet browser / app top bar matching the real /quizes/[slug] header */}
          <div className="flex h-12 items-center justify-between gap-2 border-b border-border bg-background/60 px-4 sm:px-5">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5" aria-hidden>
                <span className="size-2.5 rounded-full bg-border" />
                <span className="size-2.5 rounded-full bg-border" />
                <span className="size-2.5 rounded-full bg-border" />
              </div>
              <span className="hidden rounded-full border border-border bg-card px-3 py-0.5 text-[11.5px] font-medium text-muted-foreground sm:inline-block">
                oddbit / quiz
              </span>
              <span className="text-[12.5px] font-bold text-foreground tabular-nums">
                {current.qNumber} / 12
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-card px-2.5 text-[12px] font-bold text-foreground tabular-nums">
                <Clock className="size-3" strokeWidth={2.2} />
                13:42
              </span>

              <button
                type="button"
                onClick={handleToggleSubmit}
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3 text-[12px] font-bold text-primary-foreground transition-[opacity,transform] hover:opacity-90 active:scale-95"
              >
                {submitted ? (
                  <>
                    <RotateCcw className="size-3" strokeWidth={2.4} />
                    Reset
                  </>
                ) : (
                  "Submit"
                )}
              </button>
            </div>
          </div>

          {/* Window Body: Interactive Question Pane + Quiet Sidebar Rail */}
          <div className="grid lg:grid-cols-[1fr_220px]">
            {/* Left: Active Question Surface */}
            <div className="p-4 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-muted-foreground">
                  {current.topic}
                </span>

                <button
                  type="button"
                  onClick={handleToggleMark}
                  disabled={submitted}
                  aria-pressed={isMarked}
                  className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11.5px] font-semibold transition-colors disabled:opacity-50 ${
                    isMarked
                      ? "border-spark/50 bg-spark/15 text-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Bookmark
                    className={`size-3 ${
                      isMarked ? "fill-spark text-spark" : ""
                    }`}
                    strokeWidth={2.2}
                  />
                  {isMarked ? "Marked" : "Mark"}
                </button>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Type 1: Label-free Survey of India Map */}
                  {current.id === "map" && mapPoint && (
                    <div className="relative mt-3 flex h-[196px] items-center justify-center overflow-hidden rounded-[16px] border border-border bg-map-ocean sm:h-[214px]">
                      <svg
                        viewBox={INDIA_SOI_VIEWBOX}
                        aria-label="India outline map with marked location"
                        className="h-[92%] w-auto"
                      >
                        <path
                          d={INDIA_SOI_PATH}
                          className="fill-[#fbfaf8] stroke-[#9e9b93] dark:fill-[#1f2027] dark:stroke-[#545666]"
                          strokeWidth="1.5"
                          strokeLinejoin="round"
                        />
                        <circle
                          cx={mapPoint.x}
                          cy={mapPoint.y}
                          r="12"
                          className="fill-spark/28"
                        />
                        <circle
                          cx={mapPoint.x}
                          cy={mapPoint.y}
                          r="5.5"
                          className="fill-spark stroke-[#141210]"
                          strokeWidth="2.2"
                        />
                      </svg>
                    </div>
                  )}

                  {/* Type 2: Numbered Statements */}
                  {current.id === "statements" && current.statements && (
                    <ol className="mt-3 space-y-2 rounded-[14px] border border-border bg-background p-3.5 text-[13.5px] leading-[1.5] text-foreground sm:text-[14px]">
                      {current.statements.map((stmt, idx) => (
                        <li key={idx} className="flex items-baseline gap-2">
                          <span className="shrink-0 font-bold text-ink-accent tabular-nums">
                            {idx + 1}.
                          </span>
                          <span>{stmt}</span>
                        </li>
                      ))}
                    </ol>
                  )}

                  {/* Type 3: Pairs Grid */}
                  {current.id === "pairs" && current.pairs && (
                    <div className="mt-3 overflow-hidden rounded-[14px] border border-border bg-background text-[13.5px] sm:text-[14px]">
                      {current.pairs.map((pair, idx) => (
                        <div
                          key={idx}
                          className="grid grid-cols-[24px_1fr_1fr] items-baseline gap-2 border-b border-border/70 px-3.5 py-2.5 last:border-b-0"
                        >
                          <span className="font-bold text-ink-accent tabular-nums">
                            {idx + 1}.
                          </span>
                          <span className="font-semibold text-foreground">
                            {pair.left}
                          </span>
                          <span className="text-muted-foreground">
                            {pair.right}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Question Prompt */}
                  <div className="mt-3.5 flex items-baseline gap-2">
                    <span className="shrink-0 text-[15.5px] font-bold text-ink-accent tabular-nums">
                      {current.qNumber}.
                    </span>
                    <div className="text-[15.5px] leading-[1.35] font-bold tracking-[-0.02em] text-foreground sm:text-[17px]">
                      {current.question}
                    </div>
                  </div>

                  {/* Interactive Highlighter Options */}
                  <div
                    role="radiogroup"
                    aria-label="Preview options"
                    className="mt-3 divide-y divide-border/75 border-y border-border/75"
                  >
                    {current.options.map((opt, idx) => {
                      let state: "idle" | "selected" | "correct" | "wrong" =
                        "idle";
                      if (submitted) {
                        if (opt.id === current.correctId) state = "correct";
                        else if (opt.id === selectedId) state = "wrong";
                      } else if (opt.id === selectedId) {
                        state = "selected";
                      }

                      return (
                        <HighlighterOptionRow
                          key={opt.id}
                          index={idx}
                          label={opt.label}
                          state={state}
                          disabled={submitted}
                          compact
                          onSelect={() => handleSelect(opt.id)}
                        />
                      );
                    })}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right Sidebar Rail inside the faux window (desktop context, quiet filler bars) */}
            <div className="hidden border-l border-border bg-background/45 p-4 lg:flex lg:flex-col lg:pb-44">
              <div className="flex items-center justify-between text-[12px] font-bold text-foreground">
                <span>Questions</span>
                <span className="text-muted-foreground tabular-nums">
                  {3 - summary.skipped}/12
                </span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {PANEL_NUMBERS.map((num) => {
                  const linked = DEMO_QUESTIONS.find((q) => q.qNumber === num);
                  const isCurrent = linked?.id === activeTab;
                  const isAnswered = linked
                    ? Boolean(selections[linked.id])
                    : false;
                  const isFlagged = linked ? marked[linked.id] : false;

                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={!linked}
                      onClick={() => {
                        if (!linked) return;
                        playTickSoft();
                        setActiveTab(linked.id);
                      }}
                      className={`relative flex size-8 items-center justify-center rounded-full border text-[11.5px] font-bold tabular-nums transition-colors ${
                        isCurrent
                          ? "border-2 border-foreground bg-card text-foreground"
                          : isAnswered
                            ? "border-ink-accent/30 bg-highlighter text-highlighter-foreground"
                            : linked
                              ? "cursor-pointer border-border bg-card text-foreground hover:border-foreground/40"
                              : "cursor-default border-border/60 bg-background/70 text-muted-foreground/50"
                      }`}
                    >
                      {num}
                      {isFlagged && (
                        <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full border border-card bg-spark" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Quiet placeholder context bars for the rest of the sidebar */}
              <div className="mt-5 space-y-2 border-t border-border/70 pt-4">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-muted-foreground">Answered</span>
                  <span className="font-bold text-foreground tabular-nums">
                    {3 - summary.skipped}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-muted-foreground">Marked</span>
                  <span className="font-bold text-foreground tabular-nums">
                    {Object.values(marked).filter(Boolean).length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stageshow Satellite Card: straddles bottom-right edge on desktop, stacks cleanly on mobile */}
        <motion.div
          layout
          transition={{ type: "spring", stiffness: 360, damping: 32 }}
          style={{ boxShadow: "var(--shadow-tile)" }}
          className="mt-4 rounded-[20px] border border-border bg-card p-4 lg:absolute lg:right-0 lg:bottom-3 lg:mt-0 lg:w-[276px]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold text-foreground">
              {submitted ? "Submitted score" : "Score after submit"}
            </span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
              +2 / −2/3
            </span>
          </div>

          {submitted ? (
            <div className="mt-3">
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="text-[26px] leading-none font-bold tracking-[-0.03em] text-foreground">
                  {formattedMarks}
                </span>
                <span className="text-[13px] font-semibold text-muted-foreground">
                  / 6
                </span>
              </div>

              <div className="mt-2.5 flex items-center gap-3 text-[12px] font-semibold tabular-nums">
                <span className="inline-flex items-center gap-1 text-correct-foreground">
                  <Check className="size-3.5" strokeWidth={2.8} />
                  {summary.correct}
                </span>
                <span className="inline-flex items-center gap-1 text-incorrect-foreground">
                  <X className="size-3.5" strokeWidth={2.8} />
                  {summary.wrong}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Minus className="size-3.5" strokeWidth={2.6} />
                  {summary.skipped}
                </span>
              </div>

              <p className="mt-3 border-t border-border/80 pt-2.5 text-[12.5px] leading-[1.5] text-muted-foreground">
                {current.explanation}
              </p>
              <span className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] font-semibold text-ink-accent">
                {current.sourceLabel}
                <ExternalLink className="size-3" />
              </span>
            </div>
          ) : (
            <div className="mt-2.5">
              <p className="text-[12.5px] leading-[1.55] text-muted-foreground">
                Answers and explanations stay hidden while the clock runs. Press{" "}
                <strong className="font-semibold text-foreground">
                  Submit
                </strong>{" "}
                above to preview grading.
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
