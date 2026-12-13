"use client";

import { useState } from "react";
import { Link } from "next-view-transitions";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  ExternalLink,
  Flame,
  RotateCcw,
  Share2,
  X,
} from "lucide-react";
import {
  formatDistance,
  type QuestionAttempt,
  type QuizPack,
} from "@/lib/quiz-types";
import { BUILT_IN_QUIZZES } from "@/lib/quiz-catalog";
import { playChimeCorrect, playTapPop } from "@/lib/sound";

interface QuizResultsProps {
  pack: QuizPack;
  attempts: QuestionAttempt[];
  bestStreak: number;
  onReplay: () => void;
}

export function QuizResults({
  pack,
  attempts,
  bestStreak,
  onReplay,
}: QuizResultsProps) {
  const [copied, setCopied] = useState(false);

  const total = pack.questions.length;
  const correctCount = attempts.filter((a) => a.correct).length;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const pinDistances = attempts
    .map((a) => a.distanceKm)
    .filter((d): d is number => typeof d === "number");
  const avgDistance =
    pinDistances.length > 0
      ? Math.round(
          pinDistances.reduce((sum, v) => sum + v, 0) / pinDistances.length
        )
      : null;

  const headline =
    accuracy >= 85
      ? "Spot-on run."
      : accuracy >= 60
        ? "Sharp eye."
        : "Good warm-up.";

  const handleShare = async () => {
    playChimeCorrect();
    const url = typeof window !== "undefined" ? window.location.href : "";
    const text = `I scored ${correctCount}/${total} (${accuracy}%) on "${pack.title}" on Oddbit!`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: pack.title, text, url });
        return;
      } catch {
        // user cancelled share sheet — fall through cleanly
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(`${text} ${url}`.trim());
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        // ignore clipboard failure
      }
    }
  };

  const otherQuizzes = BUILT_IN_QUIZZES.filter((q) => q.id !== pack.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[640px] px-4 pt-6 pb-16 sm:px-6 sm:pt-10"
    >
      {/* Celebratory Score Header */}
      <div className="flex flex-col items-center text-center">
        <motion.div
          initial={{ scale: 0.78, rotate: -6, opacity: 0 }}
          animate={{ scale: 1, rotate: -2, opacity: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 22 }}
          className="relative flex size-[96px] items-center justify-center rounded-[26px] border-[3px] border-foreground bg-highlighter shadow-[var(--shadow-tile)]"
        >
          <span className="text-[30px] font-extrabold tracking-[-0.04em] text-highlighter-foreground tabular-nums">
            {correctCount}/{total}
          </span>
          {/* Subtle decorative sparks */}
          <span
            aria-hidden
            className="absolute -top-2.5 -right-2.5 flex size-7 items-center justify-center rounded-full border-2 border-card bg-spark text-white shadow-sm"
          >
            <Flame className="size-3.5" strokeWidth={2.5} />
          </span>
        </motion.div>

        <p className="mt-5 text-[12px] font-semibold tracking-[0.08em] text-ink-accent uppercase">
          {pack.title}
        </p>
        <h1 className="mt-1.5 text-[32px] leading-[1.12] font-extrabold tracking-[-0.03em] text-foreground sm:text-[40px]">
          {headline}
        </h1>
        <p className="mt-2 max-w-[420px] text-[15px] text-muted-foreground">
          You got{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {correctCount} of {total}
          </span>{" "}
          right ({accuracy}% accuracy).
        </p>

        {/* Compact 3-stat strip */}
        <dl className="mt-6 grid w-full grid-cols-3 gap-2.5 rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-capsule)]">
          <div className="flex flex-col items-center">
            <dt className="text-[11.5px] font-medium text-muted-foreground">
              Accuracy
            </dt>
            <dd className="mt-0.5 text-[20px] font-extrabold tracking-[-0.02em] text-foreground tabular-nums">
              {accuracy}%
            </dd>
          </div>
          <div className="flex flex-col items-center border-x border-border/70">
            <dt className="text-[11.5px] font-medium text-muted-foreground">
              Best streak
            </dt>
            <dd className="mt-0.5 text-[20px] font-extrabold tracking-[-0.02em] text-foreground tabular-nums">
              {bestStreak}
            </dd>
          </div>
          <div className="flex flex-col items-center">
            <dt className="text-[11.5px] font-medium text-muted-foreground">
              {avgDistance !== null ? "Avg pin error" : "Questions"}
            </dt>
            <dd className="mt-0.5 text-[20px] font-extrabold tracking-[-0.02em] text-foreground tabular-nums">
              {avgDistance !== null ? `${avgDistance} km` : total}
            </dd>
          </div>
        </dl>

        {/* Thick Rounded Action Pills */}
        <div className="mt-5 flex w-full flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex h-[56px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15.5px] font-bold text-primary-foreground shadow-[0_6px_18px_rgba(20,18,16,0.14)] transition-all hover:opacity-90 active:scale-[0.98] sm:flex-1"
          >
            <AnimatePresence mode="wait" initial={false}>
              {copied ? (
                <motion.span
                  key="copied"
                  initial={{ opacity: 0, filter: "blur(4px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center gap-2"
                >
                  <Check className="size-4 text-correct" strokeWidth={2.6} />
                  Result copied!
                </motion.span>
              ) : (
                <motion.span
                  key="share"
                  initial={{ opacity: 0, filter: "blur(4px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center gap-2"
                >
                  <Share2 className="size-4" strokeWidth={2.1} />
                  Share result
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <button
            type="button"
            onClick={() => {
              playTapPop();
              onReplay();
            }}
            className="inline-flex h-[56px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-border bg-card px-6 text-[15.5px] font-bold text-foreground transition-all hover:bg-secondary active:scale-[0.98] sm:w-auto"
          >
            <RotateCcw className="size-4" strokeWidth={2.1} />
            Play again
          </button>
        </div>
      </div>

      {/* Per-Question Review */}
      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[14px] font-bold tracking-[-0.01em] text-foreground">
            Question review
          </h2>
          <span className="text-[12.5px] font-medium text-muted-foreground tabular-nums">
            {correctCount} right · {total - correctCount} missed
          </span>
        </div>

        <ul className="space-y-2.5">
          {pack.questions.map((q, index) => {
            const attempt = attempts.find((a) => a.questionId === q.id);
            const isCorrect = attempt?.correct ?? false;

            return (
              <li
                key={q.id}
                style={{ boxShadow: "var(--shadow-capsule)" }}
                className="rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full ${
                      isCorrect
                        ? "bg-correct-surface text-correct-foreground"
                        : "bg-incorrect-surface text-incorrect-foreground"
                    }`}
                  >
                    {isCorrect ? (
                      <Check className="size-3.5" strokeWidth={2.8} />
                    ) : (
                      <X className="size-3.5" strokeWidth={2.8} />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground">
                      <span className="tabular-nums">Q{index + 1}</span>
                      <span>·</span>
                      <span>{q.category}</span>
                      {q.type === "pin" &&
                        typeof attempt?.distanceKm === "number" && (
                          <>
                            <span>·</span>
                            <span
                              className={`font-semibold tabular-nums ${
                                isCorrect
                                  ? "text-correct-foreground"
                                  : "text-incorrect-foreground"
                              }`}
                            >
                              {formatDistance(attempt.distanceKm, q.radiusKm)}{" "}
                              away
                            </span>
                          </>
                        )}
                    </div>

                    <p className="mt-1 text-[15px] font-semibold leading-snug text-foreground">
                      {q.prompt}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                      {!isCorrect && attempt && (
                        <span className="text-incorrect-foreground line-through">
                          {attempt.submittedLabel}
                        </span>
                      )}
                      <span className="font-semibold text-correct-foreground">
                        {attempt?.correctLabel}
                      </span>
                    </div>

                    {q.context && (
                      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                        {q.context}
                      </p>
                    )}

                    {q.source && (
                      <a
                        href={q.source}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-ink-accent hover:underline"
                      >
                        Source
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Try Another Quiz */}
      {otherQuizzes.length > 0 && (
        <section className="mt-10 border-t border-border pt-7">
          <h2 className="text-[13px] font-semibold text-muted-foreground">
            Try another quiz
          </h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {otherQuizzes.map((quiz) => (
              <Link
                key={quiz.id}
                href={`/quiz/${quiz.id}`}
                style={{ boxShadow: "var(--shadow-capsule)" }}
                className="group flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-foreground/25"
              >
                <div>
                  <p className="text-[14.5px] font-bold text-foreground">
                    {quiz.title}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                    {quiz.tag} · {quiz.questionCount} questions
                  </p>
                </div>
                <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
}
