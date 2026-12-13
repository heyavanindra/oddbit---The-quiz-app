"use client";

import { Link } from "next-view-transitions";
import { motion } from "motion/react";
import { Check, ExternalLink, Minus, RotateCcw, X } from "lucide-react";
import {
  isPairList,
  isStatementList,
  type GradedTestResult,
} from "@/lib/test-types";
import { playTapPop } from "@/lib/sound";
import { TestTransitionLink } from "./test-transition-link";

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function formatMarks(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export function PracticeTestResults({
  result,
  onRetake,
}: {
  result: GradedTestResult;
  onRetake: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[740px] px-4 pt-6 pb-16 sm:px-6 sm:pt-10"
    >
      {/* Score Summary */}
      <div className="rounded-[24px] border border-border bg-card p-5 shadow-[var(--shadow-capsule)] sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[12.5px] font-semibold text-muted-foreground">
              {result.title}
            </p>
            <h1 className="mt-1 text-[30px] leading-tight font-bold tracking-[-0.03em] text-foreground sm:text-[36px]">
              Results
            </h1>
          </div>

          <div className="inline-flex items-baseline gap-1.5 rounded-2xl border border-border bg-background px-4 py-2.5 tabular-nums">
            <span className="text-[28px] leading-none font-bold tracking-[-0.03em] text-foreground">
              {formatMarks(result.totalMarks)}
            </span>
            <span className="text-[14px] font-semibold text-muted-foreground">
              / {result.maxMarks}
            </span>
          </div>
        </div>

        {/* 4-Stat Breakdown */}
        <dl className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-border bg-background p-3.5">
            <dt className="text-[12px] font-medium text-muted-foreground">
              Correct
            </dt>
            <dd className="mt-1 text-[20px] font-bold text-correct-foreground tabular-nums">
              {result.correctCount}
            </dd>
          </div>
          <div className="rounded-2xl border border-border bg-background p-3.5">
            <dt className="text-[12px] font-medium text-muted-foreground">
              Wrong
            </dt>
            <dd className="mt-1 text-[20px] font-bold text-incorrect-foreground tabular-nums">
              {result.wrongCount}
            </dd>
          </div>
          <div className="rounded-2xl border border-border bg-background p-3.5">
            <dt className="text-[12px] font-medium text-muted-foreground">
              Skipped
            </dt>
            <dd className="mt-1 text-[20px] font-bold text-foreground tabular-nums">
              {result.skippedCount}
            </dd>
          </div>
          <div className="rounded-2xl border border-border bg-background p-3.5">
            <dt className="text-[12px] font-medium text-muted-foreground">
              Time
            </dt>
            <dd className="mt-1 text-[20px] font-bold text-foreground tabular-nums">
              {formatDuration(result.elapsedSeconds)}
            </dd>
          </div>
        </dl>

        {/* Actions (No Score Sharing) */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              playTapPop();
              onRetake();
            }}
            className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-6 text-[14.5px] font-bold text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98]"
          >
            <RotateCcw className="size-4" strokeWidth={2.2} />
            Retake
          </button>

          <TestTransitionLink
            href="/test"
            waitForReady="test-list"
            transitionDirection="close"
            prefetch={true}
            onClick={() => playTapPop()}
            className="inline-flex h-12 items-center justify-center rounded-full border border-border bg-background px-6 text-[14.5px] font-semibold text-foreground transition-colors duration-150 hover:border-foreground/40"
          >
            Tests
          </TestTransitionLink>

          <Link
            href="/"
            onClick={() => playTapPop()}
            className="inline-flex h-12 items-center justify-center rounded-full border border-border bg-background px-6 text-[14.5px] font-semibold text-foreground transition-colors duration-150 hover:border-foreground/40"
          >
            Home
          </Link>
        </div>
      </div>

      {/* Question-by-Question Review (Answers, Explanations & Sources) */}
      <section aria-label="Answer review" className="mt-8">
        <h2 className="mb-3 text-[14px] font-bold text-foreground">
          Answers
        </h2>

        <ul className="space-y-3">
          {result.results.map((item, idx) => {
            const selectedOption = item.options.find(
              (o) => o.id === item.selected_option
            );
            const correctOption = item.options.find(
              (o) => o.id === item.correct_option
            );

            return (
              <li
                key={item.id}
                style={{ boxShadow: "var(--shadow-capsule)" }}
                className="rounded-2xl border border-border bg-card p-4 sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full ${
                      item.outcome === "correct"
                        ? "bg-correct-surface text-correct-foreground"
                        : item.outcome === "wrong"
                          ? "bg-incorrect-surface text-incorrect-foreground"
                          : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {item.outcome === "correct" ? (
                      <Check className="size-3.5" strokeWidth={2.8} />
                    ) : item.outcome === "wrong" ? (
                      <X className="size-3.5" strokeWidth={2.8} />
                    ) : (
                      <Minus className="size-3.5" strokeWidth={2.6} />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-muted-foreground">
                      <span className="tabular-nums">Q{idx + 1}</span>
                      <span>·</span>
                      <span>{item.topic}</span>
                      <span>·</span>
                      <span
                        className={
                          item.outcome === "correct"
                            ? "text-correct-foreground"
                            : item.outcome === "wrong"
                              ? "text-incorrect-foreground"
                              : "text-muted-foreground"
                        }
                      >
                        {item.outcome === "correct"
                          ? "Correct"
                          : item.outcome === "wrong"
                            ? "Wrong"
                            : "Skipped"}
                      </span>
                    </div>

                    {/* Statements or Pairs preview */}
                    {item.type === "statements" &&
                      isStatementList(item.statements_or_pairs) && (
                        <ol className="mt-2.5 space-y-1 rounded-xl border border-border/80 bg-background p-3 text-[13.5px] leading-snug text-foreground">
                          {item.statements_or_pairs.map((s, sIdx) => (
                            <li key={sIdx} className="flex gap-2">
                              <span className="font-bold text-muted-foreground tabular-nums">
                                {sIdx + 1}.
                              </span>
                              <span>{s}</span>
                            </li>
                          ))}
                        </ol>
                      )}

                    {item.type === "pairs" &&
                      isPairList(item.statements_or_pairs) && (
                        <div className="mt-2.5 overflow-hidden rounded-xl border border-border/80 bg-background text-[13px]">
                          {item.statements_or_pairs.map((pair, pIdx) => (
                            <div
                              key={pIdx}
                              className="grid grid-cols-[24px_1fr_1fr] gap-2 border-b border-border/60 px-3 py-2 last:border-b-0"
                            >
                              <span className="font-bold text-muted-foreground tabular-nums">
                                {pIdx + 1}.
                              </span>
                              <span className="font-medium text-foreground">
                                {pair.left}
                              </span>
                              <span className="text-muted-foreground">
                                {pair.right}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                    <p className="mt-2 text-[15px] leading-snug font-semibold text-foreground">
                      {item.question}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px]">
                      {item.outcome === "wrong" && selectedOption && (
                        <span className="text-incorrect-foreground line-through">
                          Your answer: {selectedOption.id}.{" "}
                          {selectedOption.label}
                        </span>
                      )}
                      {item.outcome === "skipped" && (
                        <span className="text-muted-foreground">
                          Your answer: Skipped
                        </span>
                      )}
                      {correctOption && (
                        <span className="font-semibold text-correct-foreground">
                          Answer: {correctOption.id}. {correctOption.label}
                        </span>
                      )}
                    </div>

                    {item.explanation && (
                      <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted-foreground">
                        {item.explanation}
                      </p>
                    )}

                    {item.source_url && (
                      <a
                        href={item.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2.5 inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-accent hover:underline"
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
    </motion.div>
  );
}
