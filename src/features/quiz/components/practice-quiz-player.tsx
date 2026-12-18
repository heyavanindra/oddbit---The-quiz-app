"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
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
  Clock,
  Flag,
  LayoutGrid,
  Moon,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { authClient } from "@/features/auth/client";
import { resolveCoverIllustration } from "@/features/quiz/covers";
import { playTapPop, playTickSoft } from "@/lib/sound-effects";
import { useSound } from "@/lib/preferences/sound";
import { PracticeCoverBanner } from "./practice-cover-banner";
import { PracticeQuizResults } from "./practice-quiz-results";
import { PracticeQuizSkeleton } from "./practice-quiz-skeleton";
import { useTheme } from "@/lib/preferences/use-theme";
import type {
  GradedQuizResult,
  QuizSession,
  VersionedQuiz,
} from "@/schema/quiz/types";
import {
  createSession,
  loadSession,
  quizSessionScope,
  saveSession,
  type QuizSessionScope,
} from "../client/session-storage";
import { secondsLeft } from "../timing";
import { useQuizTimer } from "../client/use-quiz-timer";
import { QuizDialogs } from "./quiz-dialogs";
import { QuizQuestion } from "./quiz-question";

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

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const subscribe = () => () => {};

type QuizPlayerProps = {
  quiz: VersionedQuiz;
  gradeAttempt: (
    session: QuizSession,
  ) => GradedQuizResult | Promise<GradedQuizResult>;
};

export function PracticeQuizPlayer(props: QuizPlayerProps) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const { data: authSession, isPending: authPending } = authClient.useSession();
  const [resolvedScope, setResolvedScope] = useState<QuizSessionScope | null>(
    null,
  );
  const liveScope = authPending
    ? null
    : quizSessionScope(authSession?.user?.id);
  if (liveScope !== null && liveScope !== resolvedScope) {
    setResolvedScope(liveScope);
  }
  const storageScope = liveScope ?? resolvedScope;

  if (!hydrated || storageScope === null) {
    return <PracticeQuizSkeleton />;
  }

  return (
    <QuizAttempt
      key={`${props.quiz.id}:${storageScope}`}
      {...props}
      storageScope={storageScope}
    />
  );
}

function QuizAttempt({
  quiz,
  gradeAttempt,
  storageScope,
}: QuizPlayerProps & { storageScope: QuizSessionScope }) {
  const [session, setSession] = useState(() => loadSession(quiz, storageScope));
  const [gradeStatus, setGradeStatus] = useState<"idle" | "pending" | "failed">(
    "idle",
  );
  const submitting = useRef(false);
  const [theme, setTheme] = useTheme();
  const [soundOn, setSoundEnabled] = useSound();
  const reducedMotion = Boolean(useReducedMotion());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [navDirection, setNavDirection] = useState<1 | -1>(1);

  const questionScrollRef = useRef<HTMLDivElement>(null);

  const { currentIndex, answers, markedIds, result, deadlineMs } = session;
  useEffect(() => saveSession(session, storageScope), [session, storageScope]);
  function update(patch: Partial<QuizSession>) {
    setSession((prev) => ({ ...prev, ...patch }));
  }

  async function submit() {
    if (submitting.current || result) return;
    submitting.current = true;
    setGradeStatus("pending");
    setConfirmOpen(false);
    setPaletteOpen(false);
    try {
      const gradedResult = await gradeAttempt(session);
      setSession((previous) => ({ ...previous, result: gradedResult }));
      setGradeStatus("idle");
    } catch {
      setGradeStatus("failed");
    } finally {
      submitting.current = false;
    }
  }
  const remainingSeconds = useQuizTimer(session, submit);
  const locked = remainingSeconds === 0;
  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    playTickSoft();
    setTheme(next);
  }
  const toggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    if (next) playTickSoft();
  };
  const question = quiz?.questions[currentIndex] ?? null;
  const totalQuestions = quiz?.questions.length ?? 0;

  const markedSet = useMemo(() => new Set(markedIds), [markedIds]);

  const answeredCount = useMemo(() => {
    if (!quiz) return 0;
    return quiz.questions.filter((q) => Boolean(answers[q.id])).length;
  }, [quiz, answers]);

  const selectOption = useCallback(
    (optionId: string) => {
      if (
        !question ||
        result ||
        locked ||
        submitting.current ||
        !secondsLeft(deadlineMs)
      )
        return;
      playTickSoft();
      try {
        navigator.vibrate?.(10);
      } catch {
        // ignore haptic errors on unsupported browsers
      }

      setSession((prev) => {
        const answers = { ...prev.answers };
        const picked = answers[question.id] ?? [];
        if (question.selectionMode !== "multiple") {
          answers[question.id] = [optionId];
        } else if (!picked.includes(optionId)) {
          answers[question.id] = [...picked, optionId];
        } else if (picked.length === 1) {
          delete answers[question.id];
        } else {
          answers[question.id] = picked.filter((id) => id !== optionId);
        }
        return { ...prev, answers };
      });
    },
    [question, result, locked, deadlineMs],
  );

  function clearCurrent() {
    if (locked || !secondsLeft(deadlineMs)) return;
    playTickSoft();
    const next = { ...answers };
    delete next[question.id];
    update({ answers: next });
  }

  function toggleMark() {
    if (locked || !secondsLeft(deadlineMs)) return;
    playTickSoft();
    const id = question.id;
    update({
      markedIds: markedSet.has(id)
        ? markedIds.filter((item) => item !== id)
        : [...markedIds, id],
    });
  }

  const goToIndex = useCallback(
    (idx: number) => {
      if (!quiz) return;
      const clamped = Math.max(0, Math.min(quiz.questions.length - 1, idx));
      if (clamped === currentIndex) {
        setPaletteOpen(false);
        return;
      }
      setNavDirection(clamped > currentIndex ? 1 : -1);
      playTickSoft();
      setSession((prev) => ({ ...prev, currentIndex: clamped }));
      setPaletteOpen(false);
      questionScrollRef.current?.scrollTo({ top: 0 });
    },
    [quiz, currentIndex],
  );

  function handleSkip() {
    if (locked || !secondsLeft(deadlineMs)) return;
    clearCurrent();
    if (currentIndex < totalQuestions - 1) {
      setNavDirection(1);
      update({ currentIndex: currentIndex + 1 });
      questionScrollRef.current?.scrollTo({ top: 0 });
    }
  }

  function handleRetake() {
    setSession(createSession(quiz));
  }
  // Keyboard shortcuts: 1-4 / A-D pick option
  useEffect(() => {
    if (!question || result || confirmOpen || locked) return;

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

      const byLetter = /^[A-Z]$/.test(key)
        ? question.options[key.charCodeAt(0) - 65]
        : null;
      if (byLetter) {
        e.preventDefault();
        selectOption(byLetter.id);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [question, result, confirmOpen, locked, selectOption]);

  const isLowTime = remainingSeconds > 0 && remainingSeconds <= 60;
  const isActiveQuiz = Boolean(question && !result);
  const answeredPercent =
    totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;

  const coverIllustration = resolveCoverIllustration(quiz.cover_image, quiz.id);

  if (!result && (locked || gradeStatus !== "idle")) {
    return (
      <main className="grid min-h-dvh place-content-center gap-4 px-6 text-center">
        <h1 className="text-xl font-semibold">
          {locked ? "Time’s up" : "Quiz submission"}
        </h1>
        {gradeStatus === "failed" ? (
          <>
            <p role="alert">Couldn’t score your answers.</p>
            <button
              type="button"
              onClick={() => void submit()}
              className="rounded-lg border border-border px-4 py-2 font-semibold"
            >
              Try again
            </button>
          </>
        ) : (
          <p role="status">Scoring your answers…</p>
        )}
      </main>
    );
  }
  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative flex min-h-dvh flex-col text-foreground ${
          isActiveQuiz
            ? "bg-card md:bg-background lg:h-dvh lg:overflow-hidden"
            : "bg-background"
        }`}
      >
        {/* Subtle ambient periwinkle wash behind the centered desktop card */}
        {isActiveQuiz && (
          <div
            aria-hidden
            className="pointer-events-none fixed inset-0 hidden bg-[radial-gradient(65%_42%_at_50%_0%,rgba(197,189,255,0.22),transparent_70%)] md:block dark:bg-[radial-gradient(65%_42%_at_50%_0%,rgba(140,142,255,0.10),transparent_70%)]"
          />
        )}

        {/* Minimal top bar ONLY for non-active views (loading / error / results) */}
        {!isActiveQuiz && (
          <header className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur-md">
            <div className="mx-auto flex h-14 w-full max-w-[1020px] items-center justify-between gap-3 px-4 sm:px-8">
              <Link
                href="/quizes"
                prefetch={true}
                aria-label="Quizes"
                className="inline-flex h-9 items-center gap-2 rounded-full pr-3 pl-1.5 text-[14px] font-semibold text-foreground transition-colors hover:bg-secondary active:scale-95"
              >
                <ArrowLeft
                  className="size-4 text-muted-foreground"
                  strokeWidth={2.2}
                />
                <LogoMark className="size-[18px] text-foreground" />
                <span>Quizes</span>
              </Link>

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

        {/* Desktop Active Test Top Navbar (hidden on mobile/tablet) */}
        {isActiveQuiz && quiz && question && (
          <header className="z-30 hidden h-[60px] shrink-0 border-b border-border/75 bg-background/90 backdrop-blur-md lg:block">
            <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between gap-4 px-6">
              <Link
                href="/quizes"
                prefetch={true}
                aria-label="Quizes"
                className="inline-flex h-9 items-center gap-2 rounded-full pr-3 pl-1.5 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:scale-95"
              >
                <ArrowLeft className="size-4" strokeWidth={2} />
                <span className="truncate">Quizes / {quiz.title}</span>
              </Link>

              <div className="flex items-center gap-2">
                <div
                  role="timer"
                  aria-live="off"
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold tabular-nums ${
                    isLowTime ? "bg-incorrect text-white" : "text-foreground"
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
            isActiveQuiz
              ? "md:items-center md:justify-center md:px-6 md:py-8 lg:min-h-0 lg:flex-1 lg:items-stretch lg:justify-start lg:overflow-hidden lg:p-[var(--quiz-outer-pad)]"
              : ""
          }`}
        >
          {/* Result Page (Shown Only After Submission) */}
          {result && (
            <PracticeQuizResults result={result} onRetake={handleRetake} />
          )}

          {/* Active Practice Test — Full-Bleed Screen on Mobile, Centered Card on Tablet, Viewport-Contained 2-Column App on Desktop */}
          {isActiveQuiz && quiz && question && (
            <section
              aria-label={quiz.title}
              className="flex w-full flex-1 flex-col bg-card md:flex-none md:max-w-[560px] md:overflow-x-clip md:rounded-[30px] md:border md:border-border/90 md:shadow-[0_18px_48px_-14px_rgba(20,18,16,0.11),0_2px_8px_rgba(20,18,16,0.04)] dark:md:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.58)] lg:mx-auto lg:grid lg:h-full lg:min-h-0 lg:w-full lg:max-w-[1200px] lg:grid-cols-[30%_1fr] lg:overflow-hidden lg:rounded-[20px] lg:border lg:border-border/80 lg:bg-card lg:shadow-[0_20px_50px_-16px_rgba(10,10,20,0.28)] dark:lg:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.62)]"
            >
              {/* Desktop Left Column: Full-Height Editorial Illustration Panel */}
              <aside
                aria-label="Quiz overview"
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
                    {quiz.title}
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
                      transition={{
                        type: "spring",
                        stiffness: 320,
                        damping: 28,
                      }}
                    />
                  </div>
                </div>
              </aside>

              {/* Main Quiz Column: Fixed Progress Header + Scrollable Question Body + Fixed Footer on Desktop */}
              <div className="flex flex-1 flex-col lg:min-h-0 lg:min-w-0 lg:overflow-hidden">
                <PracticeCoverBanner
                  title={quiz.title}
                  illustration={coverIllustration}
                  formattedTime={formatTimer(remainingSeconds)}
                  isLowTime={isLowTime}
                  onSubmitClick={() => {
                    playTapPop();
                    setConfirmOpen(true);
                  }}
                  theme={theme}
                  soundOn={soundOn}
                  onToggleTheme={toggleTheme}
                  onToggleSound={toggleSound}
                />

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
                        aria-label={
                          markedSet.has(question.id) ? "Marked" : "Mark"
                        }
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
                      {quiz.questions.map((q, idx) => {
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
                        transition={{
                          type: "spring",
                          stiffness: 320,
                          damping: 28,
                        }}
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
                      <motion.div
                        key={question.id}
                        custom={{ dir: navDirection, reduced: reducedMotion }}
                        variants={QUESTION_STEP_VARIANTS}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        className="flex flex-col will-change-[transform,opacity,filter]"
                      >
                        <QuizQuestion
                          question={question}
                          theme={theme}
                          answer={answers[question.id] ?? []}
                          marked={markedSet.has(question.id)}
                          selectOption={selectOption}
                          toggleMark={toggleMark}
                          clearCurrent={clearCurrent}
                          handleSkip={handleSkip}
                        />
                      </motion.div>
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

        {!result && (
          <QuizDialogs
            quiz={quiz}
            session={session}
            answeredCount={answeredCount}
            paletteOpen={paletteOpen}
            confirmOpen={confirmOpen}
            setPaletteOpen={setPaletteOpen}
            setConfirmOpen={setConfirmOpen}
            goToIndex={goToIndex}
            submitQuiz={submit}
          />
        )}
      </div>
    </MotionConfig>
  );
}
