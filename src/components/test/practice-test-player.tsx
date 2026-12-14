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
  Check,
  Clock,
  Flag,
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
import { resolveCoverIllustration } from "@/lib/illustrations";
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

const QUESTION_EASE = [0.23, 1, 0.32, 1] as const;

interface QuestionTransitionCustom {
  dir: 1 | -1;
  reduced: boolean;
}

const QUESTION_STEP_VARIANTS = {
  initial: ({ dir, reduced }: QuestionTransitionCustom) => ({
    opacity: 0,
    x: reduced ? 0 : dir * 10,
    filter: reduced ? "blur(0px)" : "blur(2px)",
  }),
  animate: {
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.2,
      ease: QUESTION_EASE,
    },
  },
  exit: ({ dir, reduced }: QuestionTransitionCustom) => ({
    opacity: 0,
    x: reduced ? 0 : dir * -10,
    filter: reduced ? "blur(0px)" : "blur(2px)",
    transition: {
      duration: 0.14,
      ease: QUESTION_EASE,
    },
  }),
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
  const [bannerCollapsed, setBannerCollapsed] = useState(false);
  const [navDirection, setNavDirection] = useState<1 | -1>(1);

  const sessionReadyRef = useRef(false);
  const submittingRef = useRef(false);
  const bannerSentinelRef = useRef<HTMLDivElement>(null);
  const questionScrollRef = useRef<HTMLDivElement>(null);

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
      try {
        navigator.vibrate?.(10);
      } catch {
        // ignore haptic errors on unsupported browsers
      }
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
      if (clamped === currentIndex) {
        setPaletteOpen(false);
        return;
      }
      setNavDirection(clamped > currentIndex ? 1 : -1);
      playTickSoft();
      setCurrentIndex(clamped);
      setPaletteOpen(false);
      questionScrollRef.current?.scrollTo({ top: 0 });
    },
    [test, currentIndex]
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
      setNavDirection(1);
      setCurrentIndex((i) => i + 1);
      questionScrollRef.current?.scrollTo({ top: 0 });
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

  useEffect(() => {
    const el = bannerSentinelRef.current;
    if (!isActiveTest || !el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setBannerCollapsed(!entry.isIntersecting);
        }
      },
      { threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isActiveTest]);
  const isMapQuestion = question?.type === "map";
  const routeProgress =
    totalQuestions > 1 ? currentIndex / (totalQuestions - 1) : 0.5;
  const answeredPercent =
    totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;
  const coverIllustration = resolveCoverIllustration(
    test?.cover_image,
    test?.id ?? testSlug
  );

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative flex min-h-dvh flex-col text-foreground ${
          isActiveTest
            ? "bg-card md:bg-background lg:h-dvh lg:overflow-hidden"
            : "bg-background"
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

        {/* Mobile Sticky Collapsed Toolbar (appears when illustrated header scrolls away) */}
        {isActiveTest && test && question && (
          <div
            aria-hidden={!bannerCollapsed}
            className={`fixed inset-x-0 top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur-md transition-all duration-200 lg:hidden ${
              bannerCollapsed
                ? "pointer-events-auto translate-y-0 opacity-100"
                : "pointer-events-none -translate-y-2 opacity-0"
            }`}
          >
            <div className="flex h-13 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)]">
              <div className="flex min-w-0 items-center gap-2">
                <TestTransitionLink
                  href="/test"
                  waitForReady="test-list"
                  transitionDirection="close"
                  prefetch={true}
                  aria-label="Tests"
                  tabIndex={bannerCollapsed ? 0 : -1}
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-secondary"
                >
                  <ArrowLeft className="size-4" strokeWidth={2.2} />
                </TestTransitionLink>
                <span className="truncate text-[14.5px] font-semibold text-foreground">
                  {test.title}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12.5px] font-semibold tabular-nums ${
                    isLowTime
                      ? "bg-incorrect text-white"
                      : "text-muted-foreground"
                  }`}
                >
                  <Clock
                    className={`size-3.5 ${
                      isLowTime ? "text-white" : "text-muted-foreground"
                    }`}
                    strokeWidth={2.1}
                  />
                  {formatTimer(remainingSeconds)}
                </span>

                <button
                  type="button"
                  tabIndex={bannerCollapsed ? 0 : -1}
                  onClick={() => {
                    playTickSoft();
                    setPaletteOpen(true);
                  }}
                  aria-label="Questions"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <LayoutGrid className="size-4" strokeWidth={2} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Desktop Active Test Top Navbar (hidden on mobile/tablet) */}
        {isActiveTest && test && question && (
          <header className="z-30 hidden h-[60px] shrink-0 border-b border-border/75 bg-background/90 backdrop-blur-md lg:block">
            <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between gap-4 px-6">
              <TestTransitionLink
                href="/test"
                waitForReady="test-list"
                transitionDirection="close"
                prefetch={true}
                aria-label="Tests"
                className="inline-flex h-9 items-center gap-2 rounded-full pr-3 pl-1.5 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:scale-95"
              >
                <ArrowLeft className="size-4" strokeWidth={2} />
                <span className="truncate">Tests / {test.title}</span>
              </TestTransitionLink>

              <div className="flex items-center gap-2">
                <div
                  role="timer"
                  aria-live="off"
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold tabular-nums ${
                    isLowTime
                      ? "bg-incorrect text-white"
                      : "text-foreground"
                  }`}
                >
                  <Clock
                    className={`size-3.5 shrink-0 ${
                      isLowTime ? "text-white" : "text-muted-foreground"
                    }`}
                    strokeWidth={2.1}
                  />
                  {formatTimer(remainingSeconds)}
                </div>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:scale-95"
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
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:scale-95"
                >
                  {soundOn ? (
                    <Volume2 className="size-[15px]" strokeWidth={2} />
                  ) : (
                    <VolumeX className="size-[15px]" strokeWidth={2} />
                  )}
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    playTapPop();
                    setConfirmOpen(true);
                  }}
                  className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-secondary px-3.5 text-[13px] font-semibold text-foreground transition-colors hover:bg-secondary/80 active:scale-95 disabled:opacity-50"
                >
                  Submit
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Main Content */}
        <main
          className={`relative z-10 flex flex-1 flex-col ${
            isActiveTest
              ? "md:items-center md:justify-center md:px-6 md:py-8 lg:min-h-0 lg:flex-1 lg:items-stretch lg:justify-start lg:overflow-hidden lg:p-[var(--quiz-outer-pad)]"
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

          {/* Active Practice Test — Full-Bleed Screen on Mobile, Centered Card on Tablet, Viewport-Contained 2-Column App on Desktop */}
          {isActiveTest && test && question && (
            <section
              aria-label={test.title}
              data-vt-ready={`test-player:${test.id}`}
              style={
                {
                  viewTransitionName: "vt-test-card",
                } as CSSProperties
              }
              className="flex w-full flex-1 flex-col bg-card md:flex-none md:max-w-[560px] md:overflow-hidden md:rounded-[30px] md:border md:border-border/90 md:shadow-[0_18px_48px_-14px_rgba(20,18,16,0.11),0_2px_8px_rgba(20,18,16,0.04)] dark:md:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.58)] lg:mx-auto lg:grid lg:h-full lg:min-h-0 lg:w-full lg:max-w-[1200px] lg:grid-cols-[30%_1fr] lg:overflow-hidden lg:rounded-[20px] lg:border lg:border-border/80 lg:bg-card lg:shadow-[0_20px_50px_-16px_rgba(10,10,20,0.28)] dark:lg:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.62)]"
            >
              {/* Desktop Left Column: Full-Height Editorial Illustration Panel */}
              <aside
                aria-label="Test overview"
                style={{ backgroundColor: coverIllustration.skyColor }}
                className="hidden lg:relative lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:justify-between lg:overflow-hidden lg:border-r lg:border-border/70"
              >
                {/* Full-height cover illustration (prefers portraitSrc when available) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverIllustration.portraitSrc ?? coverIllustration.src}
                  alt=""
                  loading="eager"
                  decoding="async"
                  className="pointer-events-none absolute inset-0 size-full select-none object-cover object-center"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(12,10,26,0.72)_0%,rgba(12,10,26,0.14)_38%,rgba(12,10,26,0.16)_68%,rgba(10,12,20,0.86)_100%)]"
                />

                {/* Top-left topic kicker & test title */}
                <div className="relative z-10 p-[var(--quiz-panel-pad)]">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
                    {question.topic}
                  </p>
                  <h1 className="mt-2 text-[28px] leading-[1.12] font-bold tracking-[-0.03em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)] xl:text-[30px]">
                    {test.title}
                  </h1>
                </div>

                {/* Bottom-left factual progress & sleek bar */}
                <div className="relative z-10 p-[var(--quiz-panel-pad)]">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[13px] font-semibold text-white/95">
                      Progress
                    </p>
                    <p className="text-[12px] text-white/75 tabular-nums">
                      {String(answeredCount).padStart(2, "0")} of{" "}
                      {String(totalQuestions).padStart(2, "0")} answered
                    </p>
                  </div>
                  <div className="relative mt-2 h-1 w-full overflow-hidden rounded-full bg-white/20">
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-full bg-[#FFD08A]"
                      initial={false}
                      animate={{ width: `${answeredPercent}%` }}
                      transition={{ type: "spring", stiffness: 320, damping: 28 }}
                    />
                  </div>
                </div>
              </aside>

              {/* Main Quiz Column: Fixed Progress Header + Scrollable Question Body + Fixed Footer on Desktop */}
              <div className="flex flex-1 flex-col lg:min-h-0 lg:min-w-0 lg:overflow-hidden">
              {/* Mobile/Tablet Cover Banner (hidden on lg+ desktop) */}
              <div ref={bannerSentinelRef} className="lg:hidden">
                <PracticeCoverBanner
                  kicker={question.topic}
                  title={test.title}
                  coverImage={test.cover_image}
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
                  compact={false}
                  onToggleTheme={toggleTheme}
                  onToggleSound={toggleSound}
                />
              </div>

              {/* Unified Question Progress Header & Segmented Bar (Fixed at top on Desktop) */}
              <div className="shrink-0 px-5 pt-5 lg:px-[var(--quiz-panel-pad)] lg:pt-[var(--quiz-panel-pad)] lg:pb-4">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-[13px] font-medium text-muted-foreground tabular-nums lg:text-[12px] lg:font-semibold lg:uppercase lg:tracking-[0.1em]">
                    <span className="lg:hidden">
                      Question {String(currentIndex + 1).padStart(2, "0")} of{" "}
                      {String(totalQuestions).padStart(2, "0")}
                    </span>
                    <span className="hidden lg:inline">
                      Question {String(currentIndex + 1).padStart(2, "0")} /{" "}
                      {String(totalQuestions).padStart(2, "0")}
                    </span>
                  </p>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleMark}
                      aria-label={markedSet.has(question.id) ? "Marked" : "Mark"}
                      aria-pressed={markedSet.has(question.id)}
                      className={`hidden size-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-secondary lg:inline-flex ${
                        markedSet.has(question.id)
                          ? "text-spark"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Flag
                        className={`size-4 ${
                          markedSet.has(question.id) ? "fill-spark" : ""
                        }`}
                        strokeWidth={2}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playTickSoft();
                        setPaletteOpen(true);
                      }}
                      aria-label="Questions"
                      className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      <LayoutGrid className="size-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>

                {totalQuestions <= 20 ? (
                  <div
                    aria-label="Question progress"
                    className="mt-3 flex items-center gap-1.5"
                  >
                    {test.questions.map((q, idx) => {
                      const isCurrent = idx === currentIndex;
                      const isAnswered = Boolean(answers[q.id]);
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => goToIndex(idx)}
                          aria-label={`Question ${idx + 1}`}
                          aria-current={isCurrent ? "step" : undefined}
                          className={`h-1 flex-1 cursor-pointer rounded-full transition-all hover:h-1.5 ${
                            isCurrent
                              ? "bg-spark"
                              : isAnswered
                                ? "bg-emerald-500/80 dark:bg-[#7CA882]"
                                : "bg-border"
                          }`}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <div className="relative mt-3 h-1.5 w-full overflow-hidden rounded-full bg-border">
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-full bg-spark"
                      initial={false}
                      animate={{ width: `${answeredPercent}%` }}
                      transition={{ type: "spring", stiffness: 320, damping: 28 }}
                    />
                  </div>
                )}
              </div>

              {/* Question Body (Internally scrollable on desktop so nav footer stays pinned) */}
              <div
                ref={questionScrollRef}
                className="flex-1 px-5 pt-5 pb-6 md:flex-none md:px-6 md:pt-5 md:pb-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:px-[var(--quiz-panel-pad)] lg:pt-2 lg:pb-5"
              >
                <div className="lg:max-w-[800px]">
                <AnimatePresence
                  mode="wait"
                  initial={false}
                  custom={{ dir: navDirection, reduced: reducedMotion }}
                >
                  {isMapQuestion &&
                  typeof question.latitude === "number" &&
                  typeof question.longitude === "number" ? (
                    /* Map Layout: single PracticeMap instance stacked cleanly across mobile and desktop right workspace */
                    <motion.div
                      key={question.id}
                      custom={{ dir: navDirection, reduced: reducedMotion }}
                      variants={QUESTION_STEP_VARIANTS}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="flex flex-col gap-4 will-change-[transform,opacity,filter]"
                    >
                    {/* Prompt */}
                    <h2 className="text-[19px] leading-[1.34] font-semibold tracking-[-0.02em] text-foreground sm:text-[21px] lg:text-[22px] lg:leading-[1.35]">
                      {question.question}
                    </h2>

                    {/* Single Label-Free India Map */}
                    <div className="w-full">
                      <PracticeMap
                        questionId={question.id}
                        latitude={question.latitude}
                        longitude={question.longitude}
                        theme={theme}
                      />
                    </div>

                    {/* Options + Mobile Utility Row */}
                    <div>
                      <p className="mb-2.5 text-[13px] text-muted-foreground">
                        Select one answer
                      </p>
                      <div
                        role="radiogroup"
                        aria-label="Options"
                        className="space-y-2"
                      >
                        {question.options.map((opt, idx) => {
                          const isPicked = answers[question.id] === opt.id;
                          return (
                            <div
                              key={opt.id}
                              className={`flex min-h-[48px] items-center rounded-[14px] border px-4 transition-colors lg:min-h-[var(--quiz-option-min-h)] ${
                                isPicked
                                  ? "border-ink-accent/45"
                                  : "border-border hover:border-foreground/25"
                              }`}
                            >
                              <HighlighterOptionRow
                                index={idx}
                                label={opt.label}
                                state={isPicked ? "selected" : "idle"}
                                compact
                                onSelect={() => selectOption(opt.id)}
                              />
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 lg:hidden">
                        <button
                          type="button"
                          onClick={toggleMark}
                          aria-pressed={markedSet.has(question.id)}
                          className={`inline-flex h-8 cursor-pointer items-center gap-1.5 text-[13px] font-medium transition-colors ${
                            markedSet.has(question.id)
                              ? "text-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Flag
                            className={`size-3.5 ${
                              markedSet.has(question.id)
                                ? "fill-spark text-spark"
                                : ""
                            }`}
                            strokeWidth={2}
                          />
                          <span>
                            {markedSet.has(question.id) ? "Marked" : "Mark"}
                          </span>
                        </button>

                        <div className="flex items-center gap-3">
                          {Boolean(answers[question.id]) && (
                            <button
                              type="button"
                              onClick={clearCurrent}
                              className="inline-flex h-8 cursor-pointer items-center text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                            >
                              Clear
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={handleSkip}
                            className="inline-flex h-8 cursor-pointer items-center text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                          >
                            Skip
                          </button>
                        </div>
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
                      custom={{ dir: navDirection, reduced: reducedMotion }}
                      variants={QUESTION_STEP_VARIANTS}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="flex flex-col will-change-[transform,opacity,filter]"
                    >
                    {/* Prompt */}
                    <h2 className="text-[19px] leading-[1.34] font-semibold tracking-[-0.02em] text-foreground sm:text-[21px] lg:text-[22px] lg:leading-[1.35]">
                      {question.question}
                    </h2>

                    {/* Type 2: Clean Numbered Statements */}
                    {question.type === "statements" &&
                      isStatementList(question.statements_or_pairs) && (
                        <ol className="mt-4 space-y-2.5 text-[15px] leading-[1.55] text-foreground lg:mt-5 lg:space-y-3">
                          {question.statements_or_pairs.map((stmt, sIdx) => (
                            <li
                              key={sIdx}
                              className="flex items-baseline gap-3"
                            >
                              <span className="shrink-0 text-[13px] font-medium text-muted-foreground tabular-nums">
                                {String(sIdx + 1).padStart(2, "0")}
                              </span>
                              <span>{stmt}</span>
                            </li>
                          ))}
                        </ol>
                      )}

                    {/* Type 3: Pairs Table */}
                    {question.type === "pairs" &&
                      isPairList(question.statements_or_pairs) && (
                        <div className="mt-4 overflow-hidden rounded-[14px] border border-border bg-background/55 lg:mt-5">
                          {question.statements_or_pairs.map((pair, pIdx) => (
                            <div
                              key={pIdx}
                              className="grid grid-cols-[28px_1fr_1fr] items-baseline gap-3 border-b border-border/70 px-4 py-3 text-[14px] last:border-b-0 sm:text-[15px]"
                            >
                              <span className="font-semibold text-muted-foreground tabular-nums">
                                {String(pIdx + 1).padStart(2, "0")}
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

                    {/* Tappable Bordered Options */}
                    <p className="mt-5 mb-2 text-[13px] text-muted-foreground lg:mt-5">
                      Select one answer
                    </p>
                    <div
                      role="radiogroup"
                      aria-label="Options"
                      className="space-y-2"
                    >
                      {question.options.map((opt, idx) => {
                        const isPicked = answers[question.id] === opt.id;
                        return (
                          <div
                            key={opt.id}
                            className={`flex min-h-[48px] items-center rounded-[14px] border px-4 transition-colors lg:min-h-[var(--quiz-option-min-h)] ${
                              isPicked
                                ? "border-ink-accent/45"
                                : "border-border hover:border-foreground/25"
                            }`}
                          >
                            <HighlighterOptionRow
                              index={idx}
                              label={opt.label}
                              state={isPicked ? "selected" : "idle"}
                              compact
                              onSelect={() => selectOption(opt.id)}
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* Mobile Utility Row: Mark, Clear, Skip */}
                    <div className="mt-4 flex items-center justify-between gap-2 lg:hidden">
                      <button
                        type="button"
                        onClick={toggleMark}
                        aria-pressed={markedSet.has(question.id)}
                        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 text-[13px] font-medium transition-colors ${
                          markedSet.has(question.id)
                            ? "text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Flag
                          className={`size-3.5 ${
                            markedSet.has(question.id)
                              ? "fill-spark text-spark"
                              : ""
                          }`}
                          strokeWidth={2}
                        />
                        <span>
                          {markedSet.has(question.id) ? "Marked" : "Mark"}
                        </span>
                      </button>

                      <div className="flex items-center gap-3">
                        {Boolean(answers[question.id]) && (
                          <button
                            type="button"
                            onClick={clearCurrent}
                            className="inline-flex h-8 cursor-pointer items-center text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                          >
                            Clear
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handleSkip}
                          className="inline-flex h-8 cursor-pointer items-center text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                          Skip
                        </button>
                      </div>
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
              </div>

              {/* Desktop Bottom Footer (Pinned 64px height, always visible) */}
              <div className="hidden lg:flex lg:h-16 lg:shrink-0 lg:items-center lg:justify-between lg:border-t lg:border-border/75 lg:px-[var(--quiz-panel-pad)]">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => goToIndex(currentIndex - 1)}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 text-[14px] font-medium text-muted-foreground transition-[color,transform] duration-150 hover:text-foreground active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ArrowLeft className="size-4" strokeWidth={2} />
                  Previous
                </button>

                <div className="flex items-center gap-3">
                  {Boolean(answers[question.id]) && (
                    <button
                      type="button"
                      onClick={clearCurrent}
                      className="inline-flex h-10 cursor-pointer items-center rounded-lg px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Clear
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSkip}
                    className="inline-flex h-10 cursor-pointer items-center rounded-lg px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Skip
                  </button>

                  {currentIndex < totalQuestions - 1 ? (
                    <button
                      type="button"
                      onClick={() => goToIndex(currentIndex + 1)}
                      className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-[14px] font-semibold text-background shadow-sm transition-all hover:opacity-90 active:scale-[0.98]"
                    >
                      <span>Next</span>
                      <ArrowRight className="size-4" strokeWidth={2.2} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        playTapPop();
                        setConfirmOpen(true);
                      }}
                      className="inline-flex h-11 cursor-pointer items-center justify-center rounded-xl bg-foreground px-5 text-[14px] font-semibold text-background shadow-sm transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
                    >
                      Submit
                    </button>
                  )}
                </div>
              </div>

              {/* Thumb-Friendly Sticky Mobile Bottom Dock (Hidden on Desktop) */}
              <div className="sticky bottom-0 z-20 mt-auto border-t border-border/75 bg-card/95 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md md:static md:mt-0 md:bg-background/50 md:px-6 md:py-4 md:backdrop-blur-none lg:hidden">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => goToIndex(currentIndex - 1)}
                    aria-label="Previous"
                    className="inline-flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-foreground/35 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowLeft className="size-4" strokeWidth={2.2} />
                  </button>

                  {currentIndex < totalQuestions - 1 ? (
                    <button
                      type="button"
                      onClick={() => goToIndex(currentIndex + 1)}
                      className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-[14.5px] font-semibold text-background shadow-sm transition-all active:scale-[0.98]"
                    >
                      <span>Next</span>
                      <ArrowRight className="size-4" strokeWidth={2.2} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        playTapPop();
                        setConfirmOpen(true);
                      }}
                      className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center rounded-xl bg-foreground px-5 text-[14.5px] font-semibold text-background shadow-sm transition-all active:scale-[0.98] disabled:opacity-50"
                    >
                      Submit
                    </button>
                  )}
                </div>
              </div>
              </div>
            </section>
          )}
        </main>

        {/* Questions Navigator Bottom Sheet (Mobile) / Modal (Desktop) */}
        <AnimatePresence>
          {paletteOpen && test && !result && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Questions"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
              onClick={() => setPaletteOpen(false)}
            >
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: 40 }}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[82dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[26px] border border-border bg-card px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-popover)] sm:rounded-[24px] sm:p-5"
              >
                <div
                  aria-hidden
                  className="mx-auto mb-4 h-1 w-10 rounded-full bg-border sm:hidden"
                />

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[17px] font-bold text-foreground">
                      Questions
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-muted-foreground tabular-nums">
                      {answeredCount} of {totalQuestions} answered
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPaletteOpen(false)}
                    aria-label="Close"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-colors hover:bg-secondary/80"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2.5">
                  {test.questions.map((q, idx) => {
                    const isCurrent = idx === currentIndex;
                    const isAnswered = Boolean(answers[q.id]);
                    const isMarked = markedSet.has(q.id);
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => goToIndex(idx)}
                        className={`relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-[14px] border text-[14px] font-semibold tabular-nums transition-colors ${
                          isCurrent
                            ? "border-foreground bg-foreground text-background"
                            : isAnswered
                              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:border-[#2E4A38] dark:bg-[#24382B] dark:text-[#7CD992]"
                              : "border-border bg-background text-muted-foreground hover:border-foreground/35 hover:text-foreground"
                        }`}
                      >
                        <span>{String(idx + 1).padStart(2, "0")}</span>
                        {isMarked ? (
                          <Flag
                            className="size-3 fill-spark text-spark"
                            strokeWidth={2}
                          />
                        ) : isAnswered ? (
                          <Check className="size-3" strokeWidth={2.5} />
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center gap-4 text-[12.5px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-emerald-500 dark:bg-[#6EC884]" />
                    Answered
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-foreground" />
                    Current
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-spark" />
                    Marked
                  </span>
                </div>

                <hr className="my-4 border-border" />

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    playTapPop();
                    setPaletteOpen(false);
                    setConfirmOpen(true);
                  }}
                  className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-xl border border-border bg-secondary text-[14.5px] font-semibold text-foreground transition-colors hover:bg-secondary/80 disabled:opacity-50"
                >
                  Submit
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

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
