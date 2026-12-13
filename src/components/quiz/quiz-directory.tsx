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
  { id: "map", label: "Maps" },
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

  const totalCount = BUILT_IN_QUIZZES.length;

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-background text-foreground">
        <TopNav theme={theme} onThemeChange={handleThemeChange} />

        <main className="mx-auto w-full max-w-[1000px] flex-1 px-4 pt-6 pb-16 sm:px-8 sm:pt-12 sm:pb-20">
          {/* Editorial Header */}
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-[540px]">
              <p className="text-[12px] font-semibold tracking-[0.08em] text-ink-accent uppercase">
                Play now · {totalCount} {totalCount === 1 ? "quiz" : "quizzes"}
              </p>
              <h1 className="mt-2 text-[34px] leading-[1.08] font-bold tracking-[-0.035em] text-display-muted sm:text-[46px]">
                Pick a quiz{" "}
                <span className="font-extrabold text-foreground">
                  and tap in.
                </span>
              </h1>
              <p className="mt-3 text-[15px] leading-[1.55] text-muted-foreground sm:text-[16px]">
                Interactive maps, pin-drops, and quick trivia — tap any card to
                play instantly right in your browser.
              </p>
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
            <Link href="/" className="inline-flex items-center">
              <Logo className="h-[17px] w-auto text-foreground" aria-hidden />
            </Link>
            <p>Playful quizzes &amp; interactive maps.</p>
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
        style={{ boxShadow: "var(--shadow-capsule)" }}
        className="group flex h-full flex-col overflow-hidden rounded-[26px] border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-[var(--shadow-popover)] active:scale-[0.985]"
      >
        {/* Inset Mini Cover Banner matching the Live Quiz aesthetic */}
        <div className="p-2 pb-0">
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
              {quiz.questionCount} stops · {quiz.minutes} min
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

  const bgGradient =
    quiz.accent === "route"
      ? isDark
        ? "radial-gradient(85% 85% at 88% 15%, rgba(140, 142, 255, 0.25) 0%, transparent 65%), linear-gradient(155deg, #262146 0%, #1c1932 62%, #171625 100%)"
        : "radial-gradient(85% 85% at 88% 15%, #ded8ff 0%, transparent 64%), linear-gradient(155deg, #c5bdff 0%, #d9d3ff 58%, #e7e6ff 100%)"
      : quiz.accent === "pin"
        ? isDark
          ? "radial-gradient(75% 85% at 76% 24%, rgba(254, 149, 20, 0.18) 0%, transparent 64%), linear-gradient(155deg, #1d2038 0%, #191a2c 62%, #151622 100%)"
          : "radial-gradient(75% 85% at 78% 24%, rgba(254, 149, 20, 0.16) 0%, transparent 64%), linear-gradient(155deg, #d7d2ff 0%, #e7e6ff 56%, #f4f1ea 100%)"
        : isDark
          ? "radial-gradient(85% 85% at 20% 20%, rgba(190, 181, 255, 0.20) 0%, transparent 65%), linear-gradient(155deg, #211f35 0%, #1a1a28 65%, #161620 100%)"
          : "radial-gradient(85% 85% at 20% 20%, #e7e6ff 0%, transparent 65%), linear-gradient(155deg, #f3efe6 0%, #e7e6ff 58%, #d6d0ff 100%)";

  return (
    <div
      className="relative h-[132px] w-full overflow-hidden rounded-[19px]"
      style={showPhoto ? undefined : { background: bgGradient }}
    >
      {showPhoto && quiz.coverImage && (
        <>
          <img
            src={quiz.coverImage}
            alt=""
            onError={() => setImgFailed(true)}
            className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/15 to-black/20"
          />
        </>
      )}

      {/* Subtle bespoke sketchbook artwork per quiz mode */}
      {!showPhoto && quiz.accent === "route" && (
        <svg
          viewBox="0 0 320 132"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden
        >
          <path
            d="M -10 92 C 56 76, 98 104, 158 66 C 216 30, 266 56, 330 48"
            fill="none"
            stroke={isDark ? "#8C8EFF" : "#5347E6"}
            strokeWidth="2.6"
            strokeDasharray="6 6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity={0.45}
          />
          <path
            d="M -10 92 C 56 76, 98 104, 158 66"
            fill="none"
            stroke={isDark ? "#BEB5FF" : "#5347E6"}
            strokeWidth="2.8"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <circle
            cx="158"
            cy="66"
            r="13"
            fill={isDark ? "#BEB5FF" : "#5347E6"}
            opacity="0.18"
          />
          <circle
            cx="158"
            cy="66"
            r="5.8"
            fill="#FE9514"
            stroke={isDark ? "#F7F6F2" : "#141210"}
            strokeWidth="2"
          />
        </svg>
      )}

      {!showPhoto && quiz.accent === "pin" && (
        <svg
          viewBox="0 0 320 132"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden
        >
          <circle
            cx="212"
            cy="74"
            r="52"
            fill="none"
            stroke={isDark ? "#8C8EFF" : "#5347E6"}
            strokeWidth="1.5"
            strokeDasharray="4 5"
            opacity="0.32"
          />
          <circle
            cx="212"
            cy="74"
            r="28"
            fill={isDark ? "#8C8EFF" : "#5347E6"}
            opacity="0.12"
          />
          <line
            x1="96"
            y1="92"
            x2="212"
            y2="74"
            stroke={isDark ? "#BEB5FF" : "#5347E6"}
            strokeWidth="2.2"
            strokeDasharray="5 5"
            strokeLinecap="round"
            opacity="0.7"
          />
          <circle
            cx="96"
            cy="92"
            r="5.5"
            fill={isDark ? "#BEB5FF" : "#5347E6"}
            stroke={isDark ? "#101014" : "#FFFFFF"}
            strokeWidth="2"
          />
          <circle
            cx="212"
            cy="74"
            r="7"
            fill="#FE9514"
            stroke={isDark ? "#F7F6F2" : "#141210"}
            strokeWidth="2.2"
          />
        </svg>
      )}

      {!showPhoto && quiz.accent === "trivia" && (
        <div
          aria-hidden
          className="pointer-events-none absolute right-5 bottom-4 flex items-center gap-2"
        >
          {["1", "2", "3"].map((num, idx) => (
            <span
              key={num}
              className={`inline-flex size-9 items-center justify-center rounded-xl border text-[13px] font-bold tabular-nums shadow-xs ${
                idx === 1
                  ? "-translate-y-1.5 border-ink-accent bg-ink-accent text-white"
                  : isDark
                    ? "border-white/15 bg-white/10 text-white/80"
                    : "border-border bg-card/90 text-foreground/75"
              }`}
            >
              {num}
            </span>
          ))}
        </div>
      )}

      {/* Top Row: Tag Pill + Corner Arrow */}
      <div className="relative z-10 flex items-center justify-between p-3">
        <span
          className={`inline-flex h-7 items-center rounded-full px-2.5 text-[11.5px] font-semibold backdrop-blur-md ${
            showPhoto
              ? "bg-black/40 text-white"
              : isDark
                ? "bg-white/12 text-[#F7F6F2]"
                : "bg-card/85 text-foreground"
          }`}
        >
          {quiz.tag}
        </span>

        <span
          className={`inline-flex size-8 items-center justify-center rounded-full backdrop-blur-md transition-transform duration-150 group-hover:scale-105 ${
            showPhoto
              ? "bg-black/35 text-white"
              : isDark
                ? "bg-white/12 text-[#F7F6F2]"
                : "bg-[#141210]/10 text-[#141210]"
          }`}
        >
          <ArrowUpRight className="size-4" strokeWidth={2.3} />
        </span>
      </div>
    </div>
  );
}
