"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "next-view-transitions";
import { MotionConfig, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Clock,
  LayoutGrid,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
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
import { PracticeMap } from "./practice-map";
import { PracticeTestResults } from "./practice-test-results";

const THEME_KEY = "oddbit:theme";
const SESSION_PREFIX = "oddbit:practice-test:";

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

export function PracticeTestPlayer() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [soundOn, setSoundOn] = useState(true);

  const [test, setTest] = useState<PublicPracticeTest | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Persisted test session state
  const [startedAtMs, setStartedAtMs] = useState<number>(0);
  const [deadlineMs, setDeadlineMs] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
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

  // Load test from server API & restore (or create) refresh-safe localStorage session
  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setLoadError(null);

      try {
        const res = await fetch("/api/test", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load test.");
        const loaded = (await res.json()) as PublicPracticeTest;
        if (!active) return;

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
      } catch {
        if (!active) return;
        setLoadError("Could not load test.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [submitTest]);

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
    // Leave question unanswered if skipped and move to next question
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

  // Keyboard shortcuts: 1-4 / A-D pick option, Left/Right navigate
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

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-background text-foreground">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 w-full max-w-[1040px] items-center justify-between gap-2 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                aria-label="Home"
                className="inline-flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary"
              >
                <LogoMark className="size-[18px]" />
              </Link>

              {isActiveTest && (
                <span className="text-[13.5px] font-bold text-foreground tabular-nums">
                  {currentIndex + 1} / {totalQuestions}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Countdown Timer */}
              {isActiveTest && (
                <div
                  role="timer"
                  aria-live="off"
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-bold tabular-nums ${
                    isLowTime
                      ? "border-incorrect/40 bg-incorrect-surface text-incorrect-foreground"
                      : "border-border bg-background text-foreground"
                  }`}
                >
                  <Clock className="size-3.5" strokeWidth={2.2} />
                  {formatTimer(remainingSeconds)}
                </div>
              )}

              {/* Mobile Question List Trigger */}
              {isActiveTest && (
                <button
                  type="button"
                  onClick={() => {
                    playTickSoft();
                    setPaletteOpen(true);
                  }}
                  aria-label="Questions"
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-secondary lg:hidden"
                >
                  <LayoutGrid className="size-3.5" strokeWidth={2.1} />
                  <span className="tabular-nums">
                    {answeredCount}/{totalQuestions}
                  </span>
                </button>
              )}

              {/* Submit Button */}
              {isActiveTest && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    playTapPop();
                    setConfirmOpen(true);
                  }}
                  className="inline-flex h-9 cursor-pointer items-center rounded-full bg-primary px-4 text-[13px] font-bold text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
                >
                  Submit
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform hover:opacity-85 active:scale-95"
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
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform hover:opacity-85 active:scale-95"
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

        {/* Main Content */}
        <main className="flex-1">
          {loading && (
            <div className="mx-auto max-w-[740px] px-4 py-10 sm:px-6">
              <div className="space-y-4 rounded-[24px] border border-border bg-card p-6">
                <div className="h-6 w-2/3 animate-pulse rounded-lg bg-secondary" />
                <div className="h-56 w-full animate-pulse rounded-2xl bg-background" />
                <div className="h-12 w-full animate-pulse rounded-xl bg-background" />
                <div className="h-12 w-full animate-pulse rounded-xl bg-background" />
              </div>
            </div>
          )}

          {!loading && loadError && (
            <div className="mx-auto max-w-[480px] px-4 py-16 text-center">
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
            <PracticeTestResults result={result} onRetake={handleRetake} />
          )}

          {/* Active Practice Test */}
          {isActiveTest && test && question && (
            <div className="mx-auto w-full max-w-[1040px] px-4 pt-4 pb-8 sm:px-6 sm:pt-6">
              {/* Mobile Quick Number Strip */}
              <div
                aria-label="Question numbers"
                className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 lg:hidden"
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
                      className={`relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border text-[13px] font-bold tabular-nums transition-colors ${
                        isCurrent
                          ? "border-2 border-foreground bg-card text-foreground"
                          : isAnswered
                            ? "border-ink-accent/30 bg-highlighter text-highlighter-foreground"
                            : "border-border bg-card text-muted-foreground"
                      }`}
                    >
                      {idx + 1}
                      {isMarked && (
                        <span
                          aria-label="Marked"
                          className="absolute -top-1 -right-1 size-2.5 rounded-full border border-card bg-spark"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-6 lg:grid-cols-[1fr_260px] lg:items-start">
                {/* Question Card */}
                <div className="overflow-hidden rounded-[24px] border border-border bg-card shadow-[var(--shadow-capsule)]">
                  <div className="p-4 sm:p-6">
                    {/* Question Meta Row */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-muted-foreground">
                        {question.topic}
                      </span>

                      {markedSet.has(question.id) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-spark/15 px-2.5 py-0.5 text-[11.5px] font-semibold text-foreground">
                          <Bookmark
                            className="size-3 fill-spark text-spark"
                            strokeWidth={2}
                          />
                          Marked
                        </span>
                      )}
                    </div>

                    {/* Type 1: Map with Fixed Marker (Zero Labels) */}
                    {question.type === "map" &&
                      typeof question.latitude === "number" &&
                      typeof question.longitude === "number" && (
                        <div className="mt-3.5">
                          <PracticeMap
                            questionId={question.id}
                            latitude={question.latitude}
                            longitude={question.longitude}
                            theme={theme}
                          />
                        </div>
                      )}

                    {/* Type 2: Numbered Statements */}
                    {question.type === "statements" &&
                      isStatementList(question.statements_or_pairs) && (
                        <ol className="mt-4 space-y-2.5 rounded-[16px] border border-border bg-background p-4 text-[14.5px] leading-[1.55] text-foreground sm:text-[15px]">
                          {question.statements_or_pairs.map((stmt, sIdx) => (
                            <li key={sIdx} className="flex items-baseline gap-2.5">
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

                    {/* Question Prompt */}
                    <div className="mt-4 flex items-baseline gap-2.5">
                      <span className="shrink-0 text-[17px] font-bold text-ink-accent tabular-nums sm:text-[19px]">
                        {currentIndex + 1}.
                      </span>
                      <h1 className="text-[17.5px] leading-[1.35] font-bold tracking-[-0.02em] text-foreground sm:text-[19.5px]">
                        {question.question}
                      </h1>
                    </div>

                    {/* 4 Paper-Highlighter Options (No Spoilers Before Submit) */}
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

                    {submitError && (
                      <p className="mt-3 text-[13px] font-semibold text-incorrect-foreground">
                        {submitError}
                      </p>
                    )}
                  </div>

                  {/* Card Footer Action Bar */}
                  <div className="border-t border-border/80 bg-background/60 px-4 py-3.5 sm:px-6">
                    {/* Utility actions: Mark, Clear, Skip */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={toggleMark}
                          aria-pressed={markedSet.has(question.id)}
                          className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                            markedSet.has(question.id)
                              ? "border-spark/50 bg-spark/15 text-foreground"
                              : "border-border bg-card text-muted-foreground hover:text-foreground"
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
                            className="inline-flex h-9 cursor-pointer items-center rounded-full border border-border bg-card px-3.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleSkip}
                        className="inline-flex h-9 cursor-pointer items-center rounded-full border border-border bg-card px-3.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                      >
                        Skip
                      </button>
                    </div>

                    {/* Primary Navigation Row */}
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={currentIndex === 0}
                        onClick={() => goToIndex(currentIndex - 1)}
                        className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border bg-card px-5 text-[14.5px] font-bold text-foreground transition-colors hover:border-foreground/35 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
                      >
                        <ArrowLeft className="size-4" strokeWidth={2.2} />
                        Previous
                      </button>

                      {currentIndex < totalQuestions - 1 ? (
                        <button
                          type="button"
                          onClick={() => goToIndex(currentIndex + 1)}
                          className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-primary px-6 text-[14.5px] font-bold text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] sm:flex-none"
                        >
                          Next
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
                          className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-highlighter px-6 text-[14.5px] font-bold text-highlighter-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] disabled:opacity-50 sm:flex-none"
                        >
                          Submit
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Desktop Sticky Question Number Panel */}
                <aside
                  aria-label="Questions"
                  className="hidden rounded-[24px] border border-border bg-card p-5 shadow-[var(--shadow-capsule)] lg:sticky lg:top-20 lg:block"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-bold text-foreground">
                      Questions
                    </h2>
                    <span className="text-[12.5px] font-semibold text-muted-foreground tabular-nums">
                      {answeredCount}/{totalQuestions}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-5 gap-2">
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
                          className={`relative flex aspect-square cursor-pointer items-center justify-center rounded-xl border text-[13px] font-bold tabular-nums transition-colors ${
                            isCurrent
                              ? "border-2 border-foreground bg-card text-foreground"
                              : isAnswered
                                ? "border-ink-accent/30 bg-highlighter text-highlighter-foreground"
                                : "border-border bg-background text-muted-foreground hover:border-foreground/35 hover:text-foreground"
                          }`}
                        >
                          {idx + 1}
                          {isMarked && (
                            <span className="absolute -top-1 -right-1 size-2.5 rounded-full border border-card bg-spark" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Minimal Legend */}
                  <div className="mt-5 space-y-2 border-t border-border/75 pt-4 text-[12px] text-muted-foreground">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="size-3 rounded-sm bg-highlighter" />
                        Answered
                      </span>
                      <span className="font-semibold text-foreground tabular-nums">
                        {answeredCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="size-3 rounded-full bg-spark" />
                        Marked
                      </span>
                      <span className="font-semibold text-foreground tabular-nums">
                        {markedIds.length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="size-3 rounded-sm border border-border bg-background" />
                        Unanswered
                      </span>
                      <span className="font-semibold text-foreground tabular-nums">
                        {skippedCount}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      playTapPop();
                      setConfirmOpen(true);
                    }}
                    className="mt-5 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-primary text-[14px] font-bold text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
                  >
                    Submit
                  </button>
                </aside>
              </div>
            </div>
          )}
        </main>

        {/* Mobile Question List Sheet */}
        {paletteOpen && test && !result && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Questions"
            className="fixed inset-0 z-50 flex items-end bg-black/40 p-3 lg:hidden"
            onClick={() => setPaletteOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-[24px] border border-border bg-card p-5 shadow-[var(--shadow-popover)]"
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
                      className={`relative flex aspect-square cursor-pointer items-center justify-center rounded-xl border text-[13.5px] font-bold tabular-nums ${
                        isCurrent
                          ? "border-2 border-foreground bg-card text-foreground"
                          : isAnswered
                            ? "border-ink-accent/30 bg-highlighter text-highlighter-foreground"
                            : "border-border bg-background text-muted-foreground"
                      }`}
                    >
                      {idx + 1}
                      {isMarked && (
                        <span className="absolute -top-1 -right-1 size-2.5 rounded-full border border-card bg-spark" />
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
                  className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full bg-primary text-[14px] font-bold text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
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
