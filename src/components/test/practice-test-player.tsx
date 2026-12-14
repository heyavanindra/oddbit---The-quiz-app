"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  LayoutGrid,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { HighlighterOptionRow } from "@/components/quiz/highlighter-option-row";
import {
  getSoundEnabled,
  playTapPop,
  playTickSoft,
  setSoundEnabled,
} from "@/lib/sound";
import {
  isPairList,
  isStatementList,
  type GradedTestResult,
  type PublicPracticeTest,
} from "@/lib/test-types";
import { PracticeCoverBanner } from "./practice-cover-banner";
import { PracticeMap } from "./practice-map";
import { PracticeTestResults } from "./practice-test-results";
import {
  setActiveTransitionSlug,
  TestTransitionLink,
} from "./test-transition-link";

const THEME_KEY = "oddbit:theme";
const SESSION_PREFIX = "oddbit:practice-test:";

const QUESTION_ENTER = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const },
};

interface StoredTestSession {
  testId: string;
  startedAtMs: number;
  deadlineMs: number;
  currentIndex: number;
  answers: Record<string, string | null>;
  markedIds: string[];
  result: GradedTestResult | null;
}

function readStoredSession(testId: string): StoredTestSession | null {
  try {
    const raw = window.localStorage.getItem(`${SESSION_PREFIX}${testId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredTestSession>;
    if (
      parsed.testId !== testId ||
      typeof parsed.startedAtMs !== "number" ||
      typeof parsed.deadlineMs !== "number"
    ) {
      return null;
    }
    return {
      testId,
      startedAtMs: parsed.startedAtMs,
      deadlineMs: parsed.deadlineMs,
      currentIndex:
        typeof parsed.currentIndex === "number" && parsed.currentIndex >= 0
          ? parsed.currentIndex
          : 0,
      answers:
        parsed.answers && typeof parsed.answers === "object"
          ? parsed.answers
          : {},
      markedIds: Array.isArray(parsed.markedIds) ? parsed.markedIds : [],
      result: parsed.result ?? null,
    };
  } catch {
    return null;
  }
}

function writeStoredSession(session: StoredTestSession): void {
  try {
    window.localStorage.setItem(
      `${SESSION_PREFIX}${session.testId}`,
      JSON.stringify(session)
    );
  } catch {
    // ignore storage quota / private mode errors
  }
}

function clearStoredSession(testId: string): void {
  try {
    window.localStorage.removeItem(`${SESSION_PREFIX}${testId}`);
  } catch {
    // ignore storage errors
  }
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function PracticeTestPlayer({
  testSlug,
  initialTest,
}: {
  testSlug: string;
  initialTest?: PublicPracticeTest;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [soundOn, setSoundOn] = useState(true);

  const [test, setTest] = useState<PublicPracticeTest | null>(
    initialTest ?? null
  );
  const [loading, setLoading] = useState<boolean>(!initialTest);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Persisted test session state
  const [startedAtMs, setStartedAtMs] = useState<number>(0);
  const [deadlineMs, setDeadlineMs] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    initialTest ? Math.ceil(initialTest.time_limit_minutes * 60) : 0
  );
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [markedIds, setMarkedIds] = useState<string[]>([]);
  const [result, setResult] = useState<GradedTestResult | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const sessionReadyRef = useRef(false);
  const submittingRef = useRef(false);

  // Hydrate theme + sound preferences
  useEffect(() => {
    setSoundOn(getSoundEnabled());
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

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    playTickSoft();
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

  // Submit test answers to the server for grading
  const submitTest = useCallback(
    async (
      currentTest: PublicPracticeTest,
      currentAnswers: Record<string, string | null>,
      startMs: number,
      endMs: number,
      currentIdx: number,
      currentMarked: string[]
    ) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      setSubmitError(null);
      setConfirmOpen(false);
      setPaletteOpen(false);

      const totalLimitSec = Math.round(currentTest.time_limit_minutes * 60);
      const elapsedSeconds = Math.max(
        0,
        Math.min(totalLimitSec, Math.round((Date.now() - startMs) / 1000))
      );

      try {
        const res = await fetch("/api/test/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            testId: currentTest.id,
            answers: currentAnswers,
            elapsedSeconds,
          }),
        });

        if (!res.ok) {
          throw new Error("Could not submit test.");
        }

        const graded = (await res.json()) as GradedTestResult;
        setResult(graded);
        writeStoredSession({
          testId: currentTest.id,
          startedAtMs: startMs,
          deadlineMs: endMs,
          currentIndex: currentIdx,
          answers: currentAnswers,
          markedIds: currentMarked,
          result: graded,
        });
      } catch {
        setSubmitError("Could not submit. Try again.");
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!test?.id) return;
    setActiveTransitionSlug(test.id);

    let clearTimerId: number | null = null;
    const onPopState = () => {
      document.documentElement.dataset.vtDir = "close";
      if (clearTimerId !== null) window.clearTimeout(clearTimerId);
      clearTimerId = window.setTimeout(() => {
        if (document.documentElement.dataset.vtDir === "close") {
          delete document.documentElement.dataset.vtDir;
        }
      }, 420);
    };

    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      if (clearTimerId !== null) window.clearTimeout(clearTimerId);
    };
  }, [test?.id]);

  // Load test (from initialTest prop or server API) & restore refresh-safe localStorage session
  useEffect(() => {
    let active = true;

    const applyLoadedTest = (loaded: PublicPracticeTest) => {
      setTest(loaded);

      const existing = readStoredSession(loaded.id);
      const now = Date.now();
      const limitMs = Math.round(loaded.time_limit_minutes * 60 * 1000);

      if (existing) {
        const safeIndex = Math.min(
          existing.currentIndex,
          Math.max(0, loaded.questions.length - 1)
        );
        setStartedAtMs(existing.startedAtMs);
        setDeadlineMs(existing.deadlineMs);
        setCurrentIndex(safeIndex);
        setAnswers(existing.answers);
        setMarkedIds(existing.markedIds);
        setResult(existing.result);

        const secsLeft = Math.max(
          0,
          Math.ceil((existing.deadlineMs - now) / 1000)
        );
        setRemainingSeconds(secsLeft);
        sessionReadyRef.current = true;

        // Auto-submit if deadline expired while closed/refreshed
        if (!existing.result && secsLeft <= 0) {
          void submitTest(
            loaded,
            existing.answers,
            existing.startedAtMs,
            existing.deadlineMs,
            safeIndex,
            existing.markedIds
          );
        }
      } else {
        const fresh: StoredTestSession = {
          testId: loaded.id,
          startedAtMs: now,
          deadlineMs: now + limitMs,
          currentIndex: 0,
          answers: {},
          markedIds: [],
          result: null,
        };
        writeStoredSession(fresh);
        setStartedAtMs(fresh.startedAtMs);
        setDeadlineMs(fresh.deadlineMs);
        setCurrentIndex(0);
        setAnswers({});
        setMarkedIds([]);
        setResult(null);
        setRemainingSeconds(Math.ceil(limitMs / 1000));
        sessionReadyRef.current = true;
      }
    };

    if (initialTest && initialTest.id === testSlug) {
      applyLoadedTest(initialTest);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    async function load() {
      setLoading(true);
      setLoadError(null);

      try {
        const res = await fetch(`/api/test/${encodeURIComponent(testSlug)}`, {
          cache: "no-store",
        });
        if (res.status === 404) throw new Error("Test not found.");
        if (!res.ok) throw new Error("Failed to load test.");
        const loaded = (await res.json()) as PublicPracticeTest;
        if (!active) return;

        applyLoadedTest(loaded);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error && err.message === "Test not found."
            ? "Test not found."
            : "Could not load test."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [testSlug, initialTest, submitTest]);

  // Persist every session change immediately so refresh never loses state
  useEffect(() => {
    if (!test || !sessionReadyRef.current || startedAtMs === 0) return;
    writeStoredSession({
      testId: test.id,
      startedAtMs,
      deadlineMs,
      currentIndex,
      answers,
      markedIds,
      result,
    });
  }, [test, startedAtMs, deadlineMs, currentIndex, answers, markedIds, result]);

  // Wall-clock countdown timer — resilient to refreshes and background tabs
  useEffect(() => {
    if (!test || result || deadlineMs === 0) return;

    const tick = () => {
      const secs = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs <= 0 && !submittingRef.current) {
        void submitTest(
          test,
          answers,
          startedAtMs,
          deadlineMs,
          currentIndex,
          markedIds
        );
      }
    };

    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [
    test,
    result,
    deadlineMs,
    answers,
    startedAtMs,
    currentIndex,
    markedIds,
    submitTest,
  ]);

  const question = test?.questions[currentIndex] ?? null;
  const totalQuestions = test?.questions.length ?? 0;

  const markedSet = useMemo(() => new Set(markedIds), [markedIds]);

  const answeredCount = useMemo(() => {
    if (!test) return 0;
    return test.questions.filter((q) => Boolean(answers[q.id])).length;
  }, [test, answers]);

  const skippedCount = Math.max(0, totalQuestions - answeredCount);

  const selectOption = useCallback(
    (optionId: string) => {
      if (!question || result || submitting) return;
      playTickSoft();
      setAnswers((prev) => ({ ...prev, [question.id]: optionId }));
    },
    [question, result, submitting]
  );

  const clearCurrent = useCallback(() => {
    if (!question || result || submitting) return;
    playTickSoft();
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[question.id];
      return next;
    });
  }, [question, result, submitting]);

  const toggleMark = useCallback(() => {
    if (!question || result || submitting) return;
    playTickSoft();
    setMarkedIds((prev) =>
      prev.includes(question.id)
        ? prev.filter((id) => id !== question.id)
        : [...prev, question.id]
    );
  }, [question, result, submitting]);

  const goToIndex = useCallback(
    (idx: number) => {
      if (!test) return;
      const clamped = Math.max(0, Math.min(test.questions.length - 1, idx));
      playTickSoft();
      setCurrentIndex(clamped);
      setPaletteOpen(false);
    },
    [test]
  );

  const handleSkip = useCallback(() => {
    if (!test || !question || result || submitting) return;
    playTickSoft();
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[question.id];
      return next;
    });
    if (currentIndex < test.questions.length - 1) {
      setCurrentIndex((i) => i + 1);
    }
  }, [test, question, result, submitting, currentIndex]);

  const handleRetake = useCallback(() => {
    if (!test) return;
    clearStoredSession(test.id);
    const now = Date.now();
    const limitMs = Math.round(test.time_limit_minutes * 60 * 1000);
    const fresh: StoredTestSession = {
      testId: test.id,
      startedAtMs: now,
      deadlineMs: now + limitMs,
      currentIndex: 0,
      answers: {},
      markedIds: [],
      result: null,
    };
    writeStoredSession(fresh);
    setStartedAtMs(fresh.startedAtMs);
    setDeadlineMs(fresh.deadlineMs);
    setRemainingSeconds(Math.ceil(limitMs / 1000));
    setCurrentIndex(0);
    setAnswers({});
    setMarkedIds([]);
    setResult(null);
    setSubmitError(null);
  }, [test]);

  // Keyboard shortcuts: 1-4 / A-D pick option
  useEffect(() => {
    if (!question || result || confirmOpen || submitting) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const key = e.key.toUpperCase();
      const numIdx = Number(key) - 1;
      if (numIdx >= 0 && numIdx < question.options.length) {
        e.preventDefault();
        selectOption(question.options[numIdx].id);
        return;
      }

      const byLetter = question.options.find((o) => o.id.toUpperCase() === key);
      if (byLetter) {
        e.preventDefault();
        selectOption(byLetter.id);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [question, result, confirmOpen, submitting, selectOption]);

  const isLowTime = remainingSeconds > 0 && remainingSeconds <= 60;
  const isActiveTest = Boolean(!loading && test && question && !result);
  const isMapQuestion = question?.type === "map";
  const routeProgress =
    totalQuestions > 1 ? currentIndex / (totalQuestions - 1) : 0.5;
  const answeredPercent =
    totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative flex min-h-dvh flex-col text-foreground ${
          isActiveTest ? "bg-card md:bg-background" : "bg-background"
        }`}
      >
        {/* Subtle ambient periwinkle wash behind the centered desktop card */}
        {isActiveTest && (
          <div
            aria-hidden
            className="pointer-events-none fixed inset-0 hidden bg-[radial-gradient(65%_42%_at_50%_0%,rgba(197,189,255,0.22),transparent_70%)] md:block dark:bg-[radial-gradient(65%_42%_at_50%_0%,rgba(140,142,255,0.10),transparent_70%)]"
          />
        )}

        {/* Minimal top bar ONLY for non-active views (loading / error / results) */}
        {!isActiveTest && (
          <header className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur-md">
            <div className="mx-auto flex h-14 w-full max-w-[1020px] items-center justify-between gap-3 px-4 sm:px-8">
              <TestTransitionLink
                href="/test"
                waitForReady="test-list"
                transitionDirection="close"
                prefetch={true}
                aria-label="Tests"
                className="inline-flex h-9 items-center gap-2 rounded-full pr-3 pl-1.5 text-[14px] font-semibold text-foreground transition-colors hover:bg-secondary active:scale-95"
              >
                <ArrowLeft
                  className="size-4 text-muted-foreground"
                  strokeWidth={2.2}
                />
                <LogoMark className="size-[18px] text-foreground" />
                <span>Tests</span>
              </TestTransitionLink>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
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
                  aria-label={soundOn ? "Mute" : "Unmute"}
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
            isActiveTest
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
                  <div className="mt-4 h-12 w-full animate-pulse rounded-2xl bg-background" />
                  <div className="h-12 w-full animate-pulse rounded-2xl bg-background" />
                  <div className="h-12 w-full animate-pulse rounded-2xl bg-background" />
                </div>
                <div className="border-t border-border/80 bg-background/45 p-4">
                  <div className="h-[54px] w-full animate-pulse rounded-full bg-secondary" />
                </div>
              </div>
            </div>
          )}

          {/* Error Fallback */}
          {!loading && loadError && (
            <div
              data-vt-ready={`test-player:${testSlug}`}
              className="mx-auto max-w-[480px] px-4 py-16 text-center"
            >
              <p className="text-[16px] font-semibold text-foreground">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 inline-flex h-11 cursor-pointer items-center rounded-full bg-primary px-6 text-[14px] font-bold text-primary-foreground"
              >
                Retry
              </button>
            </div>
          )}

          {/* Result Page (Shown Only After Submission) */}
          {!loading && result && (
            <div data-vt-ready={`test-player:${testSlug}`}>
              <PracticeTestResults result={result} onRetake={handleRetake} />
            </div>
          )}

          {/* Active Practice Test — Full-Bleed Screen on Mobile, Centered Tactile Card on Desktop */}
          {isActiveTest && test && question && (
            <section
              aria-label={test.title}
              data-vt-ready={`test-player:${test.id}`}
              style={
                {
                  viewTransitionName: "vt-test-card",
                } as CSSProperties
              }
              className={`flex w-full flex-1 flex-col bg-card md:flex-none md:overflow-hidden md:rounded-[30px] md:border md:border-border/90 md:shadow-[0_18px_48px_-14px_rgba(20,18,16,0.11),0_2px_8px_rgba(20,18,16,0.04)] dark:md:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.58)] ${
                isMapQuestion
                  ? "md:max-w-[560px] lg:max-w-[940px]"
                  : "md:max-w-[560px]"
              }`}
            >
              {/* Full-Bleed Top Cover Banner matching original UI */}
              <PracticeCoverBanner
                kicker={`Question ${currentIndex + 1} of ${totalQuestions} · ${question.topic}`}
                title={test.title}
                transitionSlug={test.id}
                progress={routeProgress}
                formattedTime={formatTimer(remainingSeconds)}
                isLowTime={isLowTime}
                onSubmitClick={() => {
                  playTapPop();
                  setConfirmOpen(true);
                }}
                submitting={submitting}
                theme={theme}
                soundOn={soundOn}
                compact={isMapQuestion}
                onToggleTheme={toggleTheme}
                onToggleSound={toggleSound}
              />

              {/* Compact Clickable Question Numbers Strip + Overview Trigger */}
              <div className="flex items-center gap-2 border-b border-border/75 bg-background/35 px-4 py-2 md:px-6">
                <div
                  aria-label="Question numbers"
                  className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto px-1 py-1.5"
                >
                  {test.questions.map((q, idx) => {
                    const isCurrent = idx === currentIndex;
                    const isAnswered = Boolean(answers[q.id]);
                    const isMarked = markedSet.has(q.id);

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => goToIndex(idx)}
                        aria-label={`Question ${idx + 1}`}
                        aria-current={isCurrent ? "step" : undefined}
                        className={`relative flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border text-[12.5px] font-bold tabular-nums transition-colors ${
                          isCurrent
                            ? "border-2 border-foreground bg-card text-foreground"
                            : isAnswered
                              ? "border-ink-accent/30 bg-highlighter text-highlighter-foreground"
                              : "border-border bg-background text-muted-foreground hover:border-foreground/35 hover:text-foreground"
                        }`}
                      >
                        {idx + 1}
                        {isMarked && (
                          <span
                            aria-label="Marked"
                            className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border border-card bg-spark"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playTickSoft();
                    setPaletteOpen(true);
                  }}
                  aria-label="Questions"
                  className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-secondary active:scale-95"
                >
                  <LayoutGrid className="size-3.5" strokeWidth={2.1} />
                </button>
              </div>

              {/* Question Body */}
              <div className="flex-1 px-5 pt-5 pb-5 md:flex-none md:px-6 md:pt-5 md:pb-5">
                <AnimatePresence initial={false}>
                  {isMapQuestion &&
                  typeof question.latitude === "number" &&
                  typeof question.longitude === "number" ? (
                    /* Map Layout: single CSS Grid keeps ONE PracticeMap instance across mobile (between prompt & options) and desktop (right split column) */
                    <motion.div
                      key={question.id}
                      initial={reducedMotion ? false : QUESTION_ENTER.initial}
                      animate={QUESTION_ENTER.animate}
                      transition={QUESTION_ENTER.transition}
                      className="flex flex-col gap-4 lg:grid lg:grid-cols-[380px_1fr] lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-6 lg:gap-y-4"
                    >
                    {/* Numbered Prompt */}
                    <div className="flex items-baseline gap-2.5 lg:col-start-1 lg:row-start-1">
                      <span className="shrink-0 text-[18px] font-bold text-ink-accent tabular-nums sm:text-[20px]">
                        {currentIndex + 1}.
                      </span>
                      <h2 className="text-[18.5px] leading-[1.3] font-bold tracking-[-0.02em] text-foreground sm:text-[20.5px]">
                        {question.question}
                      </h2>
                    </div>

                    {/* Single Label-Free India Map */}
                    <div className="w-full lg:col-start-2 lg:row-start-1 lg:row-span-3">
                      <PracticeMap
                        questionId={question.id}
                        latitude={question.latitude}
                        longitude={question.longitude}
                        theme={theme}
                      />
                    </div>

                    {/* Options + Compact Utility Actions */}
                    <div className="lg:col-start-1 lg:row-start-2">
                      <div
                        role="radiogroup"
                        aria-label="Options"
                        className="divide-y divide-border/75 border-y border-border/75"
                      >
                        {question.options.map((opt, idx) => {
                          const isPicked = answers[question.id] === opt.id;
                          return (
                            <HighlighterOptionRow
                              key={opt.id}
                              index={idx}
                              label={opt.label}
                              state={isPicked ? "selected" : "idle"}
                              compact
                              onSelect={() => selectOption(opt.id)}
                            />
                          );
                        })}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={toggleMark}
                            aria-pressed={markedSet.has(question.id)}
                            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-semibold transition-colors ${
                              markedSet.has(question.id)
                                ? "border-spark/50 bg-spark/15 text-foreground"
                                : "border-border bg-background text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <Bookmark
                              className={`size-3.5 ${
                                markedSet.has(question.id)
                                  ? "fill-spark text-spark"
                                  : ""
                              }`}
                              strokeWidth={2.1}
                            />
                            {markedSet.has(question.id) ? "Marked" : "Mark"}
                          </button>

                          {Boolean(answers[question.id]) && (
                            <button
                              type="button"
                              onClick={clearCurrent}
                              className="inline-flex h-8 cursor-pointer items-center rounded-full border border-border bg-background px-3 text-[12.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                            >
                              Clear
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={handleSkip}
                          className="inline-flex h-8 cursor-pointer items-center rounded-full border border-border bg-background px-3 text-[12.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                        >
                          Skip
                        </button>
                      </div>

                      {submitError && (
                        <p className="mt-3 text-[13px] font-semibold text-incorrect-foreground">
                          {submitError}
                        </p>
                      )}
                    </div>
                  </motion.div>
                ) : (
                    /* Statements & Pairs Single-Column Layout */
                    <motion.div
                      key={question.id}
                      initial={reducedMotion ? false : QUESTION_ENTER.initial}
                      animate={QUESTION_ENTER.animate}
                      transition={QUESTION_ENTER.transition}
                      className="flex flex-col"
                    >
                    {/* Numbered Prompt */}
                    <div className="flex items-baseline gap-2.5">
                      <span className="shrink-0 text-[18px] font-bold text-ink-accent tabular-nums sm:text-[20px]">
                        {currentIndex + 1}.
                      </span>
                      <h2 className="text-[18.5px] leading-[1.3] font-bold tracking-[-0.02em] text-foreground sm:text-[20.5px]">
                        {question.question}
                      </h2>
                    </div>

                    {/* Type 2: Numbered Statements */}
                    {question.type === "statements" &&
                      isStatementList(question.statements_or_pairs) && (
                        <ol className="mt-4 space-y-2.5 rounded-[16px] border border-border bg-background p-4 text-[14.5px] leading-[1.55] text-foreground sm:text-[15px]">
                          {question.statements_or_pairs.map((stmt, sIdx) => (
                            <li
                              key={sIdx}
                              className="flex items-baseline gap-2.5"
                            >
                              <span className="shrink-0 text-[13.5px] font-bold text-ink-accent tabular-nums">
                                {sIdx + 1}.
                              </span>
                              <span>{stmt}</span>
                            </li>
                          ))}
                        </ol>
                      )}

                    {/* Type 3: Pairs Table */}
                    {question.type === "pairs" &&
                      isPairList(question.statements_or_pairs) && (
                        <div className="mt-4 overflow-hidden rounded-[16px] border border-border bg-background">
                          {question.statements_or_pairs.map((pair, pIdx) => (
                            <div
                              key={pIdx}
                              className="grid grid-cols-[28px_1fr_1fr] items-baseline gap-3 border-b border-border/70 px-4 py-3 text-[14px] last:border-b-0 sm:text-[15px]"
                            >
                              <span className="font-bold text-ink-accent tabular-nums">
                                {pIdx + 1}.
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

                    {/* 4 Paper-Highlighter Options */}
                    <div
                      role="radiogroup"
                      aria-label="Options"
                      className="mt-4 divide-y divide-border/75 border-y border-border/75"
                    >
                      {question.options.map((opt, idx) => {
                        const isPicked = answers[question.id] === opt.id;
                        return (
                          <HighlighterOptionRow
                            key={opt.id}
                            index={idx}
                            label={opt.label}
                            state={isPicked ? "selected" : "idle"}
                            onSelect={() => selectOption(opt.id)}
                          />
                        );
                      })}
                    </div>

                    {/* Utility Actions: Mark, Clear, Skip */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={toggleMark}
                          aria-pressed={markedSet.has(question.id)}
                          className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-semibold transition-colors ${
                            markedSet.has(question.id)
                              ? "border-spark/50 bg-spark/15 text-foreground"
                              : "border-border bg-background text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Bookmark
                            className={`size-3.5 ${
                              markedSet.has(question.id)
                                ? "fill-spark text-spark"
                                : ""
                            }`}
                            strokeWidth={2.1}
                          />
                          {markedSet.has(question.id) ? "Marked" : "Mark"}
                        </button>

                        {Boolean(answers[question.id]) && (
                          <button
                            type="button"
                            onClick={clearCurrent}
                            className="inline-flex h-8 cursor-pointer items-center rounded-full border border-border bg-background px-3 text-[12.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleSkip}
                        className="inline-flex h-8 cursor-pointer items-center rounded-full border border-border bg-background px-3 text-[12.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                      >
                        Skip
                      </button>
                    </div>

                    {submitError && (
                      <p className="mt-3 text-[13px] font-semibold text-incorrect-foreground">
                        {submitError}
                      </p>
                    )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Hairline-Separated Bottom Dock: Sticky on Mobile, Card Footer on Desktop */}
              <div className="sticky bottom-0 z-20 mt-auto border-t border-border/80 bg-card/95 px-5 pt-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] backdrop-blur-md md:static md:mt-0 md:bg-background/50 md:px-6 md:pt-4 md:pb-5 md:backdrop-blur-none">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-muted-foreground">
                    Answered
                    {markedIds.length > 0 && (
                      <span className="font-medium text-muted-foreground/80">
                        {" "}
                        · {markedIds.length} marked
                      </span>
                    )}
                  </span>

                  <div className="relative h-5 overflow-hidden text-[14px] font-bold text-foreground tabular-nums">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={answeredCount}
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
                        {answeredCount}/{totalQuestions}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                </div>

                <div className="relative mt-1.5 h-[7px] w-full overflow-hidden rounded-full bg-secondary">
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-full bg-ink-accent"
                    initial={false}
                    animate={{ width: `${answeredPercent}%` }}
                    transition={{ type: "spring", stiffness: 340, damping: 30 }}
                  />
                </div>

                <div className="mt-3.5 flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => goToIndex(currentIndex - 1)}
                    className="inline-flex h-[54px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border bg-card px-5 text-[15px] font-bold text-foreground transition-colors hover:border-foreground/35 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowLeft className="size-4" strokeWidth={2.2} />
                    Previous
                  </button>

                  {currentIndex < totalQuestions - 1 ? (
                    <button
                      type="button"
                      onClick={() => goToIndex(currentIndex + 1)}
                      className={buttonVariants({
                        variant: "primary",
                        className:
                          "h-[54px] flex-1 cursor-pointer gap-1.5 px-6 text-[16px] tracking-[-0.01em] shadow-[0_6px_18px_rgba(20,18,16,0.16)]",
                      })}
                    >
                      <span>Next</span>
                      <ArrowRight className="size-[18px]" strokeWidth={2.4} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        playTapPop();
                        setConfirmOpen(true);
                      }}
                      className="inline-flex h-[54px] flex-1 cursor-pointer items-center justify-center rounded-full bg-highlighter px-6 text-[16px] font-bold tracking-[-0.01em] text-highlighter-foreground shadow-[0_6px_18px_rgba(83,71,230,0.18)] transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-50"
                    >
                      Submit
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}
        </main>

        {/* Questions Overview Modal (Desktop & Mobile) */}
        {paletteOpen && test && !result && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Questions"
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center sm:p-4"
            onClick={() => setPaletteOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[440px] rounded-[24px] border border-border bg-card p-5 shadow-[var(--shadow-popover)]"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-foreground">
                  Questions
                </h2>
                <button
                  type="button"
                  onClick={() => setPaletteOpen(false)}
                  aria-label="Close"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-6 gap-2">
                {test.questions.map((q, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered = Boolean(answers[q.id]);
                  const isMarked = markedSet.has(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => goToIndex(idx)}
                      className={`relative flex aspect-square cursor-pointer items-center justify-center rounded-full border text-[13.5px] font-bold tabular-nums transition-colors ${
                        isCurrent
                          ? "border-2 border-foreground bg-card text-foreground"
                          : isAnswered
                            ? "border-ink-accent/30 bg-highlighter text-highlighter-foreground"
                            : "border-border bg-background text-muted-foreground hover:border-foreground/35 hover:text-foreground"
                      }`}
                    >
                      {idx + 1}
                      {isMarked && (
                        <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border border-card bg-spark" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border/75 pt-3 text-[12.5px] text-muted-foreground tabular-nums">
                <span>Answered: {answeredCount}</span>
                <span>Marked: {markedIds.length}</span>
                <span>Skipped: {skippedCount}</span>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  playTapPop();
                  setPaletteOpen(false);
                  setConfirmOpen(true);
                }}
                className={buttonVariants({
                  variant: "primary",
                  className: "mt-4 h-12 w-full cursor-pointer text-[14.5px]",
                })}
              >
                Submit
              </button>
            </motion.div>
          </div>
        )}

        {/* Submit Confirmation Dialog */}
        {confirmOpen && test && !result && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Submit test"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setConfirmOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[380px] rounded-[24px] border border-border bg-card p-6 shadow-[var(--shadow-popover)]"
            >
              <h2 className="text-[19px] font-bold text-foreground">
                Submit test?
              </h2>

              <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-border bg-background p-3 text-center">
                <div>
                  <dt className="text-[11.5px] text-muted-foreground">
                    Answered
                  </dt>
                  <dd className="mt-0.5 text-[18px] font-bold text-foreground tabular-nums">
                    {answeredCount}
                  </dd>
                </div>
                <div className="border-x border-border/70">
                  <dt className="text-[11.5px] text-muted-foreground">
                    Skipped
                  </dt>
                  <dd className="mt-0.5 text-[18px] font-bold text-foreground tabular-nums">
                    {skippedCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11.5px] text-muted-foreground">
                    Marked
                  </dt>
                  <dd className="mt-0.5 text-[18px] font-bold text-foreground tabular-nums">
                    {markedIds.length}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-[14px] font-semibold text-foreground transition-colors hover:border-foreground/35"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    void submitTest(
                      test,
                      answers,
                      startedAtMs,
                      deadlineMs,
                      currentIndex,
                      markedIds
                    )
                  }
                  className={buttonVariants({
                    variant: "primary",
                    className: "h-11 flex-1 cursor-pointer text-[14px]",
                  })}
                >
                  {submitting ? "Submitting..." : "Submit"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
