"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "next-view-transitions";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Moon,
  Search,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import {
  formatDistance,
  INDIA_STATES_AND_UTS,
  isMapQuestion,
  scorePin,
  type Coordinates,
  type QuestionAttempt,
  type QuizPack,
  type QuizQuestion,
} from "@/lib/quiz-types";
import { BUILT_IN_QUIZZES, fetchQuizPack } from "@/lib/quiz-catalog";
import {
  getSoundEnabled,
  playChimeCorrect,
  playTapPop,
  playThudWrong,
  playTickSoft,
  setSoundEnabled,
} from "@/lib/sound";
import { InteractiveQuizMap } from "./interactive-quiz-map";
import { QuizCoverBanner } from "./quiz-cover-banner";
import { QuizResults } from "./quiz-results";

const THEME_KEY = "oddbit:theme";

const QUESTION_ENTER = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
};

export function QuizPlayer({ quizId }: { quizId: string }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [soundOn, setSoundOn] = useState(true);

  const [pack, setPack] = useState<QuizPack | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Active quiz state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pinGuess, setPinGuess] = useState<Coordinates | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [lastResult, setLastResult] = useState<QuestionAttempt | null>(null);
  const [attempts, setAttempts] = useState<QuestionAttempt[]>([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [completed, setCompleted] = useState(false);

  // Region picker search filter
  const [regionQuery, setRegionQuery] = useState("");

  // Sync theme & sound preferences on mount
  useEffect(() => {
    setSoundOn(getSoundEnabled());
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") {
        setTheme(saved);
        document.documentElement.classList.toggle("dark", saved === "dark");
      } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        setTheme("dark");
        document.documentElement.classList.add("dark");
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Load quiz JSON pack
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    fetchQuizPack(quizId).then(({ pack: loaded, error }) => {
      if (!active) return;
      setPack(loaded);
      setLoadError(error ?? null);
      setLoading(false);
      setCurrentIndex(0);
      setSelectedId(null);
      setPinGuess(null);
      setRevealed(false);
      setLastResult(null);
      setAttempts([]);
      setStreak(0);
      setBestStreak(0);
      setCompleted(false);
      setRegionQuery("");
    });

    return () => {
      active = false;
    };
  }, [quizId]);

  const toggleTheme = () => {
    playTickSoft();
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playTickSoft();
  };

  const question: QuizQuestion | null = pack
    ? (pack.questions[currentIndex] ?? null)
    : null;

  const canSubmit = useMemo(() => {
    if (!question || revealed) return false;
    if (question.type === "pin") return pinGuess !== null;
    return selectedId !== null;
  }, [question, revealed, pinGuess, selectedId]);

  const handleSubmit = useCallback(() => {
    if (!question || revealed) return;

    let attempt: QuestionAttempt | null = null;

    if (question.type === "pin") {
      if (!pinGuess) return;
      const scored = scorePin(pinGuess, question.target, question.radiusKm);
      attempt = {
        questionId: question.id,
        correct: scored.correct,
        submittedLabel: `${formatDistance(scored.distanceKm, question.radiusKm)} away`,
        correctLabel: question.answer,
        distanceKm: scored.distanceKm,
      };
    } else if (question.type === "mcq") {
      if (!selectedId) return;
      const picked = question.options.find((o) => o.id === selectedId);
      const right = question.options.find((o) => o.id === question.correctId);
      attempt = {
        questionId: question.id,
        correct: selectedId === question.correctId,
        submittedLabel: picked?.label ?? selectedId,
        correctLabel: right?.label ?? question.correctId,
      };
    } else if (question.type === "map-point") {
      if (!selectedId) return;
      const picked = question.points.find((p) => p.id === selectedId);
      const right = question.points.find((p) => p.id === question.correctId);
      attempt = {
        questionId: question.id,
        correct: selectedId === question.correctId,
        submittedLabel: picked?.label ?? selectedId,
        correctLabel: right?.label ?? question.correctId,
      };
    } else if (question.type === "map-region") {
      if (!selectedId) return;
      const isRight = question.correctRegions.includes(selectedId);
      attempt = {
        questionId: question.id,
        correct: isRight,
        submittedLabel: selectedId,
        correctLabel: question.answer,
      };
    }

    if (!attempt) return;

    setRevealed(true);
    setLastResult(attempt);
    setAttempts((prev) => [...prev, attempt]);

    if (attempt.correct) {
      playChimeCorrect();
      setStreak((prev) => {
        const next = prev + 1;
        setBestStreak((best) => Math.max(best, next));
        return next;
      });
    } else {
      playThudWrong();
      setStreak(0);
    }
  }, [question, revealed, pinGuess, selectedId]);

  const handleAdvance = useCallback(() => {
    if (!pack || !revealed) return;
    playTapPop();

    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    if (currentIndex + 1 >= pack.questions.length) {
      setCompleted(true);
      return;
    }

    setCurrentIndex((i) => i + 1);
    setSelectedId(null);
    setPinGuess(null);
    setRevealed(false);
    setLastResult(null);
    setRegionQuery("");
  }, [pack, revealed, currentIndex]);

  const handleReplay = () => {
    setCurrentIndex(0);
    setSelectedId(null);
    setPinGuess(null);
    setRevealed(false);
    setLastResult(null);
    setAttempts([]);
    setStreak(0);
    setBestStreak(0);
    setCompleted(false);
    setRegionQuery("");
  };

  // Desktop keyboard ergonomics: 1-5 select options, Enter submits / advances
  useEffect(() => {
    if (!question || completed) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key === "Enter") {
        if (revealed) {
          e.preventDefault();
          handleAdvance();
        } else if (canSubmit) {
          e.preventDefault();
          handleSubmit();
        }
        return;
      }

      if (!revealed && question.type === "mcq") {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < question.options.length) {
          e.preventDefault();
          playTickSoft();
          setSelectedId(question.options[idx].id);
        }
      }

      if (!revealed && question.type === "map-point") {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < question.points.length) {
          e.preventDefault();
          playTickSoft();
          setSelectedId(question.points[idx].id);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [question, completed, revealed, canSubmit, handleSubmit, handleAdvance]);

  const filteredStates = useMemo(() => {
    const q = regionQuery.trim().toLowerCase();
    if (!q) return INDIA_STATES_AND_UTS;
    return INDIA_STATES_AND_UTS.filter((s) => s.toLowerCase().includes(q));
  }, [regionQuery]);

  const totalQuestions = pack?.questions.length ?? 0;
  const correctCount = attempts.filter((a) => a.correct).length;
  const answeredCount = attempts.length;
  const scorePercent =
    totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0;
  const answeredPercent =
    totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;
  const routeProgress =
    totalQuestions > 1 ? currentIndex / (totalQuestions - 1) : 0.5;

  const isActiveQuestion = Boolean(!loading && pack && question && !completed);
  const mapQuestion = question ? isMapQuestion(question) : false;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative flex min-h-dvh flex-col text-foreground ${
          isActiveQuestion ? "bg-card md:bg-background" : "bg-background"
        }`}
      >
        {/* Subtle ambient periwinkle wash behind the centered desktop card */}
        {isActiveQuestion && (
          <div
            aria-hidden
            className="pointer-events-none fixed inset-0 hidden bg-[radial-gradient(65%_42%_at_50%_0%,rgba(197,189,255,0.22),transparent_70%)] md:block dark:bg-[radial-gradient(65%_42%_at_50%_0%,rgba(140,142,255,0.10),transparent_70%)]"
          />
        )}

        {/* Minimal top bar ONLY for non-active views (loading / not-found / results) */}
        {!isActiveQuestion && (
          <header className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur-md">
            <div className="mx-auto flex h-14 w-full max-w-[1020px] items-center justify-between gap-3 px-4 sm:px-8">
              <Link
                href="/quiz"
                aria-label="Back to all quizzes"
                className="inline-flex h-9 items-center gap-2 rounded-full pr-3 pl-1.5 text-[14px] font-semibold text-foreground transition-colors hover:bg-secondary active:scale-95"
              >
                <ArrowLeft
                  className="size-4 text-muted-foreground"
                  strokeWidth={2.2}
                />
                <LogoMark className="size-[18px] text-foreground" />
                <span>Quizzes</span>
              </Link>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    theme === "dark"
                      ? "Switch to Day Paper"
                      : "Switch to Night Ink"
                  }
                  className="inline-flex size-[34px] cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform hover:opacity-85 active:scale-95"
                >
                  {theme === "dark" ? (
                    <Sun className="size-[15px]" strokeWidth={2} />
                  ) : (
                    <Moon className="size-[15px]" strokeWidth={2} />
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleSound}
                  aria-label={soundOn ? "Mute sounds" : "Enable sounds"}
                  className="inline-flex size-[34px] cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform hover:opacity-85 active:scale-95"
                >
                  {soundOn ? (
                    <Volume2 className="size-[15px]" strokeWidth={2} />
                  ) : (
                    <VolumeX
                      className="size-[15px] text-muted-foreground"
                      strokeWidth={2}
                    />
                  )}
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Main Content */}
        <main
          className={`relative z-10 flex flex-1 flex-col ${
            isActiveQuestion
              ? "md:items-center md:justify-center md:px-6 md:py-8"
              : ""
          }`}
        >
          {/* Loading Skeleton */}
          {loading && (
            <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center px-3.5 py-6">
              <div className="overflow-hidden rounded-[30px] border border-border bg-card shadow-[0_18px_48px_-14px_rgba(20,18,16,0.10),0_2px_8px_rgba(20,18,16,0.04)]">
                <div className="p-2.5 pb-0">
                  <div className="h-[172px] w-full animate-pulse rounded-[22px] bg-highlighter-soft" />
                </div>
                <div className="space-y-3 p-5">
                  <div className="h-7 w-4/5 animate-pulse rounded-xl bg-secondary" />
                  <div className="mt-4 h-13 w-full animate-pulse rounded-2xl bg-background" />
                  <div className="h-13 w-full animate-pulse rounded-2xl bg-background" />
                  <div className="h-13 w-full animate-pulse rounded-2xl bg-background" />
                </div>
                <div className="border-t border-border/80 bg-background/45 p-4">
                  <div className="h-[56px] w-full animate-pulse rounded-full bg-secondary" />
                </div>
              </div>
            </div>
          )}

          {/* Not Found Fallback */}
          {!loading && !pack && (
            <div className="mx-auto w-full max-w-[540px] px-4 py-10 sm:px-6 sm:py-14">
              <p className="text-[12.5px] font-semibold tracking-[0.06em] text-ink-accent uppercase">
                Quiz not found
              </p>
              <h1 className="mt-2 text-[28px] leading-[1.15] font-extrabold tracking-[-0.03em] text-foreground sm:text-[34px]">
                Pick a quiz to start playing.
              </h1>
              {loadError && (
                <p className="mt-2 text-[14.5px] text-muted-foreground">
                  {loadError}
                </p>
              )}

              <div className="mt-6 grid gap-2.5">
                {BUILT_IN_QUIZZES.map((quiz) => (
                  <Link
                    key={quiz.id}
                    href={`/quiz/${quiz.id}`}
                    style={{ boxShadow: "var(--shadow-capsule)" }}
                    className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-foreground/30"
                  >
                    <div>
                      <p className="text-[15px] font-bold text-foreground">
                        {quiz.title}
                      </p>
                      <p className="mt-0.5 text-[13px] text-muted-foreground">
                        {quiz.tag} · {quiz.questionCount} questions
                      </p>
                    </div>
                    <ArrowRight className="size-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>

              <Link
                href="/quiz"
                className="mt-6 inline-flex h-[54px] w-full items-center justify-center rounded-full bg-primary text-[15px] font-bold text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98]"
              >
                Browse all quizzes
              </Link>
            </div>
          )}

          {/* Completed Results View */}
          {!loading && pack && completed && (
            <QuizResults
              pack={pack}
              attempts={attempts}
              bestStreak={bestStreak}
              onReplay={handleReplay}
            />
          )}

          {/* Active Question Stage — Entire Full-Bleed Screen on Mobile, Centered Tactile Card on Desktop */}
          {isActiveQuestion && pack && question && (
            <section
              aria-label={pack.title}
              className={`flex w-full flex-1 flex-col bg-card md:flex-none md:overflow-hidden md:rounded-[30px] md:border md:border-border/90 md:shadow-[0_18px_48px_-14px_rgba(20,18,16,0.11),0_2px_8px_rgba(20,18,16,0.04)] dark:md:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.58)] ${
                mapQuestion
                  ? "md:max-w-[540px] lg:max-w-[940px]"
                  : "md:max-w-[480px]"
              }`}
            >
              {/* Full-Bleed Top Cover Banner with Rounded Bottom Corners */}
              <QuizCoverBanner
                kicker={`Stop ${currentIndex + 1} of ${totalQuestions} · ${question.category}`}
                title={question.title ?? pack.title}
                coverImage={question.coverImage ?? pack.coverImage}
                progress={routeProgress}
                theme={theme}
                soundOn={soundOn}
                streak={streak}
                radiusKm={
                  question.type === "pin" ? question.radiusKm : undefined
                }
                compact={mapQuestion}
                onToggleTheme={toggleTheme}
                onToggleSound={toggleSound}
              />

              {/* Quiz Body: Numbered Question + Options / Interactive Map */}
              <div className="flex-1 px-5 pt-5 pb-6 md:flex-none md:px-6 md:pt-5 md:pb-6">
                <div
                  className={
                    mapQuestion
                      ? "flex flex-col gap-4 lg:grid lg:grid-cols-[370px_1fr] lg:items-start lg:gap-6"
                      : "flex flex-col"
                  }
                >
                  {/* Left / Primary Column: Numbered Prompt, Options & Reveal */}
                  <motion.div
                    key={question.id}
                    {...QUESTION_ENTER}
                    className="flex flex-col"
                  >
                    {/* Numbered Question Prompt ("1. ...") */}
                    <div className="flex items-baseline gap-2.5">
                      <span className="shrink-0 text-[18px] font-bold text-ink-accent tabular-nums sm:text-[20px]">
                        {currentIndex + 1}.
                      </span>
                      <h2 className="text-[18.5px] leading-[1.3] font-bold tracking-[-0.02em] text-foreground sm:text-[20.5px]">
                        {question.prompt}
                      </h2>
                    </div>

                    {/* Map Question Helper Subtitle */}
                    {mapQuestion && !revealed && (
                      <p className="mt-1.5 pl-6 text-[13px] text-muted-foreground sm:text-[13.5px]">
                        {question.type === "pin" &&
                          (pinGuess
                            ? "Pin placed — tap anywhere else to adjust, or lock it in."
                            : "Tap anywhere on the map to drop your pin.")}
                        {question.type === "map-point" &&
                          "Tap a dot on the map or pick an option below."}
                        {question.type === "map-region" &&
                          "Tap a state directly on the map or search below."}
                      </p>
                    )}

                    {/* ---- MCQ Options (Tactile Warm-Paper Rows with White Keycaps) ---- */}
                    {question.type === "mcq" && (
                      <div
                        role="radiogroup"
                        aria-label="Answer choices"
                        className="mt-4 grid gap-2.5"
                      >
                        {question.options.map((opt, idx) => {
                          const isPicked = selectedId === opt.id;
                          const isRight =
                            revealed && opt.id === question.correctId;
                          const isWrong =
                            revealed &&
                            isPicked &&
                            opt.id !== question.correctId;

                          return (
                            <motion.button
                              key={opt.id}
                              type="button"
                              disabled={revealed}
                              animate={
                                isWrong
                                  ? { x: [0, -5, 5, -3, 3, 0] }
                                  : { x: 0 }
                              }
                              transition={{ duration: 0.24 }}
                              onClick={() => {
                                if (revealed) return;
                                playTickSoft();
                                setSelectedId(opt.id);
                              }}
                              aria-checked={isPicked}
                              role="radio"
                              className={`flex min-h-[52px] w-full cursor-pointer items-center gap-3 rounded-[16px] border px-3.5 py-2.5 text-left transition-all duration-150 active:scale-[0.985] disabled:cursor-default ${
                                isRight
                                  ? "border-correct bg-correct-surface text-correct-foreground"
                                  : isWrong
                                    ? "border-incorrect bg-incorrect-surface text-incorrect-foreground"
                                    : isPicked
                                      ? "border-ink-accent bg-highlighter-soft text-foreground"
                                      : "border-border bg-background text-foreground hover:border-foreground/25"
                              }`}
                            >
                              <span
                                className={`inline-flex size-7 shrink-0 items-center justify-center rounded-[9px] border text-[12.5px] font-bold tabular-nums transition-colors ${
                                  isRight
                                    ? "border-correct bg-correct text-[#141210]"
                                    : isWrong
                                      ? "border-incorrect bg-incorrect text-white"
                                      : isPicked
                                        ? "border-ink-accent bg-ink-accent text-white"
                                        : "border-border bg-card text-muted-foreground shadow-[0_1px_2px_rgba(20,18,16,0.04)]"
                                }`}
                              >
                                {idx + 1}
                              </span>

                              <span className="flex-1 text-[15px] leading-snug font-semibold">
                                {opt.label}
                              </span>

                              {isRight && (
                                <motion.span
                                  initial={{ scale: 0.5, y: 4 }}
                                  animate={{ scale: 1, y: [4, -4, 0] }}
                                  transition={{
                                    type: "spring",
                                    stiffness: 460,
                                    damping: 20,
                                  }}
                                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-correct text-[#141210]"
                                >
                                  <Check
                                    className="size-3.5"
                                    strokeWidth={2.8}
                                  />
                                </motion.span>
                              )}

                              {isWrong && (
                                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-incorrect text-white">
                                  <X
                                    className="size-3.5"
                                    strokeWidth={2.8}
                                  />
                                </span>
                              )}
                            </motion.button>
                          );
                        })}
                      </div>
                    )}

                    {/* ---- Numbered Options for map-point ---- */}
                    {question.type === "map-point" && (
                      <div
                        role="radiogroup"
                        aria-label="Map location choices"
                        className="mt-3.5 grid gap-2"
                      >
                        {question.points.map((pt, idx) => {
                          const isPicked = selectedId === pt.id;
                          const isRight =
                            revealed && pt.id === question.correctId;
                          const isWrong =
                            revealed &&
                            isPicked &&
                            pt.id !== question.correctId;

                          return (
                            <button
                              key={pt.id}
                              type="button"
                              disabled={revealed}
                              aria-checked={isPicked}
                              role="radio"
                              onClick={() => {
                                if (revealed) return;
                                playTickSoft();
                                setSelectedId(pt.id);
                              }}
                              className={`flex min-h-[46px] w-full cursor-pointer items-center gap-3 rounded-[14px] border px-3 py-2 text-left transition-all active:scale-[0.985] disabled:cursor-default ${
                                isRight
                                  ? "border-correct bg-correct-surface text-correct-foreground"
                                  : isWrong
                                    ? "border-incorrect bg-incorrect-surface text-incorrect-foreground"
                                    : isPicked
                                      ? "border-ink-accent bg-highlighter-soft text-foreground"
                                      : "border-border bg-background text-foreground hover:border-foreground/25"
                              }`}
                            >
                              <span
                                className={`inline-flex size-7 shrink-0 items-center justify-center rounded-[8px] border text-[12px] font-bold tabular-nums transition-colors ${
                                  isRight
                                    ? "border-correct bg-correct text-[#141210]"
                                    : isWrong
                                      ? "border-incorrect bg-incorrect text-white"
                                      : isPicked
                                        ? "border-ink-accent bg-ink-accent text-white"
                                        : "border-border bg-card text-muted-foreground"
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <span className="flex-1 text-[14.5px] font-semibold">
                                {pt.label}
                              </span>
                              {isRight && (
                                <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-correct text-[#141210]">
                                  <Check
                                    className="size-3"
                                    strokeWidth={2.8}
                                  />
                                </span>
                              )}
                              {isWrong && (
                                <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-incorrect text-white">
                                  <X className="size-3" strokeWidth={2.8} />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* ---- Accessible Searchable State Picker for map-region ---- */}
                    {question.type === "map-region" && !revealed && (
                      <div className="mt-3.5">
                        <div className="relative">
                          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-placeholder" />
                          <input
                            type="text"
                            value={regionQuery}
                            onChange={(e) => setRegionQuery(e.target.value)}
                            placeholder="Or search a state / UT..."
                            aria-label="Filter states and union territories"
                            className="h-11 w-full rounded-[14px] border border-border bg-background pr-4 pl-10 text-[16px] text-foreground placeholder:text-placeholder outline-none focus:border-ink-accent sm:text-[14px]"
                          />
                        </div>
                        {regionQuery.trim().length > 0 && (
                          <div className="mt-2 flex max-h-[124px] flex-wrap gap-1.5 overflow-y-auto rounded-[14px] border border-border bg-background p-2.5">
                            {filteredStates.map((stateName) => {
                              const picked = selectedId === stateName;
                              return (
                                <button
                                  key={stateName}
                                  type="button"
                                  onClick={() => {
                                    playTickSoft();
                                    setSelectedId(stateName);
                                    setRegionQuery("");
                                  }}
                                  className={`cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                                    picked
                                      ? "bg-highlighter text-highlighter-foreground"
                                      : "bg-card text-foreground hover:bg-highlighter-soft"
                                  }`}
                                >
                                  {stateName}
                                </button>
                              );
                            })}
                            {filteredStates.length === 0 && (
                              <span className="px-2 py-1 text-[13px] text-muted-foreground">
                                No matching state found.
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* ---- Reveal Feedback & Explanation Card ---- */}
                    {revealed && lastResult && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.2,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        role="status"
                        aria-live="assertive"
                        className={`mt-3.5 rounded-[16px] border p-3.5 ${
                          lastResult.correct
                            ? "border-correct/60 bg-correct-surface"
                            : "border-incorrect/50 bg-incorrect-surface"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full ${
                              lastResult.correct
                                ? "bg-correct text-[#141210]"
                                : "bg-incorrect text-white"
                            }`}
                          >
                            {lastResult.correct ? (
                              <Check className="size-3.5" strokeWidth={2.8} />
                            ) : (
                              <X className="size-3.5" strokeWidth={2.8} />
                            )}
                          </span>

                          <p
                            className={`text-[14px] font-bold ${
                              lastResult.correct
                                ? "text-correct-foreground"
                                : "text-incorrect-foreground"
                            }`}
                          >
                            {question.type === "pin" &&
                            typeof lastResult.distanceKm === "number"
                              ? lastResult.correct
                                ? `Spot on · ${formatDistance(lastResult.distanceKm, question.radiusKm)} away`
                                : `${formatDistance(lastResult.distanceKm, question.radiusKm)} away · ${lastResult.correctLabel}`
                              : lastResult.correct
                                ? "Correct!"
                                : `Answer: ${lastResult.correctLabel}`}
                          </p>
                        </div>

                        {question.context && (
                          <p className="mt-1.5 text-[13px] leading-relaxed text-foreground/85">
                            {question.context}
                          </p>
                        )}

                        {question.source && (
                          <a
                            href={question.source}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-semibold text-ink-accent hover:underline"
                          >
                            Verify source
                            <ExternalLink className="size-3" />
                          </a>
                        )}
                      </motion.div>
                    )}
                  </motion.div>

                  {/* Interactive MapLibre Canvas — stays continuously mounted across map questions */}
                  {isMapQuestion(question) && (
                    <div className="w-full">
                      <InteractiveQuizMap
                        question={question}
                        theme={theme}
                        revealed={revealed}
                        pinGuess={pinGuess}
                        onPinGuess={setPinGuess}
                        selectedId={selectedId}
                        onSelectId={setSelectedId}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Hairline-Separated Bottom Dock: Pinned to Screen Bottom on Mobile, Card Footer on Desktop */}
              <div className="sticky bottom-0 z-20 mt-auto border-t border-border/80 bg-card/95 px-5 pt-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] backdrop-blur-md md:static md:mt-0 md:bg-background/50 md:px-6 md:pt-4 md:pb-5 md:backdrop-blur-none">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-muted-foreground">
                    Score
                  </span>
                  <div className="relative h-5 overflow-hidden text-[14px] font-bold text-foreground tabular-nums">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={correctCount}
                        initial={{ y: 12, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -12, opacity: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 28,
                        }}
                        className="inline-block"
                      >
                        {correctCount}/{totalQuestions}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                </div>

                <div className="relative mt-1.5 h-[7px] w-full overflow-hidden rounded-full bg-secondary">
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-full bg-highlighter/60"
                    initial={false}
                    animate={{ width: `${answeredPercent}%` }}
                    transition={{ type: "spring", stiffness: 320, damping: 32 }}
                  />
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-full bg-ink-accent"
                    initial={false}
                    animate={{ width: `${scorePercent}%` }}
                    transition={{ type: "spring", stiffness: 340, damping: 30 }}
                  />
                </div>

                <div className="mt-3.5">
                  <PrimaryQuizAction
                    question={question}
                    revealed={revealed}
                    canSubmit={canSubmit}
                    isLast={currentIndex + 1 >= totalQuestions}
                    onSubmit={handleSubmit}
                    onAdvance={handleAdvance}
                  />
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </MotionConfig>
  );
}

function PrimaryQuizAction({
  question,
  revealed,
  canSubmit,
  isLast,
  onSubmit,
  onAdvance,
}: {
  question: QuizQuestion;
  revealed: boolean;
  canSubmit: boolean;
  isLast: boolean;
  onSubmit: () => void;
  onAdvance: () => void;
}) {
  const idleLabel =
    question.type === "pin"
      ? "Tap map to drop a pin"
      : question.type === "map-region"
        ? "Tap a state on the map"
        : question.type === "map-point"
          ? "Pick a spot on the map"
          : "Check answer";

  const readyLabel =
    question.type === "pin" ? "Lock in pin" : "Check answer";

  const nextLabel = isLast ? "See results" : "Next question";

  if (revealed) {
    return (
      <button
        type="button"
        onClick={onAdvance}
        className="inline-flex h-[56px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-highlighter px-6 text-[16px] font-bold tracking-[-0.01em] text-highlighter-foreground shadow-[0_6px_18px_rgba(83,71,230,0.18)] transition-all hover:opacity-95 active:scale-[0.98]"
      >
        <span>{nextLabel}</span>
        <ArrowRight className="size-[18px]" strokeWidth={2.5} />
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={!canSubmit}
      onClick={onSubmit}
      className="inline-flex h-[56px] w-full cursor-pointer items-center justify-center rounded-full bg-primary px-6 text-[16px] font-bold tracking-[-0.01em] text-primary-foreground shadow-[0_6px_18px_rgba(20,18,16,0.16)] transition-all hover:opacity-92 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground disabled:shadow-none"
    >
      {canSubmit ? readyLabel : idleLabel}
    </button>
  );
}
