"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "next-view-transitions";
import { MotionConfig, motion } from "motion/react";
import { ArrowUpRight, Compass, MapPin, Zap } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { TopNav } from "@/components/landing/top-nav";
import { BUILT_IN_QUIZZES, type BuiltInQuizMeta } from "@/lib/quiz-catalog";
import { playTapPop, playTickSoft } from "@/lib/sound";

const THEME_KEY = "oddbit:theme";

type FilterId = "all" | "map" | "trivia";

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "map", label: "Map quizzes" },
  { id: "trivia", label: "Trivia" },
];

export function QuizDirectory() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [filter, setFilter] = useState<FilterId>("all");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") {
        setTheme(saved);
        document.documentElement.classList.toggle("dark", saved === "dark");
        return;
      }
      if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        setTheme("dark");
        document.documentElement.classList.add("dark");
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleThemeChange = (next: "light" | "dark") => {
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  const filteredQuizzes = useMemo(() => {
    if (filter === "all") return BUILT_IN_QUIZZES;
    if (filter === "map") {
      return BUILT_IN_QUIZZES.filter(
        (q) => q.kind === "map" || q.kind === "mixed"
      );
    }
    return BUILT_IN_QUIZZES.filter(
      (q) => q.kind === "trivia" || q.kind === "mixed"
    );
  }, [filter]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-background text-foreground">
        <TopNav theme={theme} onThemeChange={handleThemeChange} />

        <main className="mx-auto w-full max-w-[1000px] flex-1 px-4 pt-6 pb-16 sm:px-8 sm:pt-12 sm:pb-20">
          {/* Editorial Header */}
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-[540px]">
              <h1 className="text-[34px] leading-[1.08] font-bold tracking-[-0.035em] text-foreground sm:text-[46px]">
                Pick a quiz
              </h1>
            </div>

            {/* Segmented Filter Pill */}
            <div
              role="group"
              aria-label="Filter quizzes"
              className="inline-flex h-[40px] self-start rounded-full bg-secondary p-[3.5px] md:self-auto"
            >
              {FILTERS.map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      playTickSoft();
                      setFilter(item.id);
                    }}
                    className={`relative h-full cursor-pointer rounded-full px-4 text-[13px] transition-colors ${
                      active
                        ? "font-semibold text-foreground"
                        : "font-medium text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="oddbit-quiz-filter"
                        transition={{
                          type: "spring",
                          stiffness: 500,
                          damping: 36,
                        }}
                        style={{ boxShadow: "var(--shadow-thumb)" }}
                        className="absolute inset-0 rounded-full bg-card"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quizzes Grid */}
          <section aria-label="Available quizzes" className="mt-8 sm:mt-10">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredQuizzes.map((quiz, index) => (
                <QuizCard
                  key={quiz.id}
                  quiz={quiz}
                  theme={theme}
                  index={index}
                />
              ))}
            </div>
          </section>
        </main>

        {/* Minimal Footer */}
        <footer className="border-t border-border">
          <div className="mx-auto flex w-full max-w-[1000px] flex-col items-center justify-between gap-3 px-4 py-7 text-[13px] text-muted-foreground sm:flex-row sm:px-8">
            <Link href="/" aria-label="Oddbit home" className="inline-flex items-center">
              <Logo className="h-[17px] w-auto text-foreground" aria-hidden />
            </Link>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

function QuizCard({
  quiz,
  theme,
  index,
}: {
  quiz: BuiltInQuizMeta;
  theme: "light" | "dark";
  index: number;
}) {
  const isDark = theme === "dark";
  const ModeIcon =
    quiz.kind === "map" ? MapPin : quiz.kind === "mixed" ? Compass : Zap;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        delay: index * 0.05,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="h-full"
    >
      <Link
        href={`/quiz/${encodeURIComponent(quiz.id)}`}
        onClick={() => playTapPop()}
        className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-border bg-card transition-all duration-150 hover:-translate-y-0.5 hover:border-foreground/25 active:scale-[0.985]"
      >
        {/* Flat matte recessed well matching the hero's paper-and-ink craft */}
        <div className="p-2.5 pb-0">
          <CardCoverArt quiz={quiz} isDark={isDark} />
        </div>

        {/* Title + Description */}
        <div className="flex flex-1 flex-col px-4.5 pt-4 pb-4.5">
          <h2 className="text-[19px] leading-[1.2] font-bold tracking-[-0.02em] text-foreground">
            {quiz.title}
          </h2>
          <p className="mt-1.5 line-clamp-2 flex-1 text-[13.5px] leading-[1.5] text-muted-foreground">
            {quiz.description}
          </p>

          {/* Hairline Footer Row */}
          <div className="mt-4 flex items-center justify-between border-t border-border/75 pt-3.5">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground tabular-nums">
              <ModeIcon
                className="size-3.5 text-ink-accent"
                strokeWidth={2.2}
              />
              {quiz.questionCount} questions · About {quiz.minutes} min
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-[12.5px] font-bold text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              Play
              <ArrowUpRight
                className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                strokeWidth={2.4}
              />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function CardCoverArt({
  quiz,
  isDark,
}: {
  quiz: BuiltInQuizMeta;
  isDark: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showPhoto = Boolean(quiz.coverImage && !imgFailed);

  const inkStroke = isDark ? "#BEB5FF" : "#5347E6";
  const mutedLine = isDark ? "#383944" : "#D6D3CC";
  const dotFill = isDark ? "#F7F6F2" : "#141210";
  const paperFill = isDark ? "#101014" : "#F9F8F4";

  return (
    <div className="relative h-[136px] w-full overflow-hidden rounded-[16px] border border-border/80 bg-background">
      {/* Subtle flat drafting dot-grid texture (zero glow, zero gradient) */}
      {!showPhoto && (
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 size-full text-foreground/[0.08]"
        >
          <defs>
            <pattern
              id={`oddbit-grid-${quiz.id}`}
              width="16"
              height="16"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1.5" cy="1.5" r="1" fill="currentColor" />
            </pattern>
          </defs>
          <rect
            width="100%"
            height="100%"
            fill={`url(#oddbit-grid-${quiz.id})`}
          />
        </svg>
      )}

      {showPhoto && quiz.coverImage && (
        <img
          src={quiz.coverImage}
          alt=""
          onError={() => setImgFailed(true)}
          className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      )}

      {/* Flat crisp cartographic / tactile art per quiz mode */}
      {!showPhoto && quiz.accent === "route" && (
        <svg
          viewBox="0 0 320 136"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden
        >
          {/* Dashed remaining route */}
          <path
            d="M 16 102 C 74 86, 110 110, 164 72 C 216 36, 260 64, 304 54"
            fill="none"
            stroke={mutedLine}
            strokeWidth="2.4"
            strokeDasharray="5 6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          {/* Solid completed trail */}
          <path
            d="M 16 102 C 74 86, 110 110, 164 72"
            fill="none"
            stroke={inkStroke}
            strokeWidth="2.6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          {/* Start & end flat waypoint nodes */}
          <circle
            cx="54"
            cy="94"
            r="4"
            fill={paperFill}
            stroke={inkStroke}
            strokeWidth="2.2"
          />
          <circle
            cx="264"
            cy="55"
            r="4"
            fill={paperFill}
            stroke={mutedLine}
            strokeWidth="2"
          />
          {/* Active flat tangerine stop pin (solid stroke, zero glow) */}
          <circle
            cx="164"
            cy="72"
            r="6.2"
            fill="#FE9514"
            stroke={dotFill}
            strokeWidth="2.2"
          />
        </svg>
      )}

      {!showPhoto && quiz.accent === "pin" && (
        <svg
          viewBox="0 0 320 136"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden
        >
          {/* Clean hairline distance rings (zero glow fill) */}
          <circle
            cx="212"
            cy="76"
            r="46"
            fill="none"
            stroke={mutedLine}
            strokeWidth="1.4"
            strokeDasharray="4 5"
          />
          <circle
            cx="212"
            cy="76"
            r="24"
            fill="none"
            stroke={inkStroke}
            strokeWidth="1.5"
            opacity="0.65"
          />
          {/* Measurement line */}
          <line
            x1="102"
            y1="94"
            x2="212"
            y2="76"
            stroke={inkStroke}
            strokeWidth="2.2"
            strokeDasharray="4 5"
            strokeLinecap="round"
          />
          {/* Guess dot */}
          <circle
            cx="102"
            cy="94"
            r="5"
            fill={inkStroke}
            stroke={paperFill}
            strokeWidth="2"
          />
          {/* Target dot */}
          <circle
            cx="212"
            cy="76"
            r="6.2"
            fill="#FE9514"
            stroke={dotFill}
            strokeWidth="2.2"
          />
        </svg>
      )}

      {!showPhoto && quiz.accent === "trivia" && (
        <div
          aria-hidden
          className="pointer-events-none absolute right-5 bottom-4.5 flex items-end gap-2.5"
        >
          <span className="inline-flex size-10 -rotate-4 items-center justify-center rounded-[12px] border border-border bg-card text-[13.5px] font-bold text-muted-foreground tabular-nums">
            1
          </span>
          <span className="inline-flex size-11 -translate-y-1.5 rotate-3 items-center justify-center rounded-[13px] border-2 border-foreground bg-highlighter text-[15px] font-extrabold text-highlighter-foreground tabular-nums">
            2
          </span>
          <span className="inline-flex size-10 rotate-4 items-center justify-center rounded-[12px] border border-border bg-card text-[13.5px] font-bold text-muted-foreground tabular-nums">
            3
          </span>
        </div>
      )}

      {/* Top-Left Crisp Matte Tag Pill */}
      <div className="relative z-10 flex items-center p-3">
        <span
          className={`inline-flex h-7 items-center rounded-full px-2.5 text-[11.5px] font-semibold ${
            showPhoto
              ? "bg-black/65 text-white"
              : "border border-border bg-card text-foreground"
          }`}
        >
          {quiz.tag}
        </span>
      </div>
    </div>
  );
}
