import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Flag, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { playTapPop } from "@/lib/sound-effects";
import type { QuizSession, VersionedQuiz } from "../types";

export function QuizDialogs({
  quiz,
  session,
  answeredCount,
  paletteOpen,
  confirmOpen,
  setPaletteOpen,
  setConfirmOpen,
  goToIndex,
  submitQuiz,
  submitting,
}: {
  quiz: VersionedQuiz;
  session: QuizSession;
  answeredCount: number;
  paletteOpen: boolean;
  confirmOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  setConfirmOpen: (open: boolean) => void;
  goToIndex: (index: number) => void;
  submitQuiz: () => void;
  submitting: boolean;
}) {
  const { answers, currentIndex, markedIds } = session;
  const totalQuestions = quiz.questions.length;
  const skippedCount = totalQuestions - answeredCount;
  const reducedMotion = useReducedMotion();
  return (
    <>
      <AnimatePresence>
        {paletteOpen && (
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
                {quiz.questions.map((q, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered = Boolean(answers[q.id]);
                  const isMarked = markedIds.includes(q.id);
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
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Submit quiz"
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
              Submit quiz?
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
                <dt className="text-[11.5px] text-muted-foreground">Skipped</dt>
                <dd className="mt-0.5 text-[18px] font-bold text-foreground tabular-nums">
                  {skippedCount}
                </dd>
              </div>
              <div>
                <dt className="text-[11.5px] text-muted-foreground">Marked</dt>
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
                onClick={() => void submitQuiz()}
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
    </>
  );
}
