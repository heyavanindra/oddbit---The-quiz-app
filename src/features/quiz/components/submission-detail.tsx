"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  ExternalLink,
  Minus,
  RotateCcw,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { authClient } from "@/features/auth/client";
import { GoogleSignInModal } from "@/features/auth/components/google-sign-in-modal";
import { playTapPop, playTickSoft } from "@/lib/sound-effects";
import { useTRPC } from "@/trpc/client";
import { isPairList, isStatementList } from "../question-content";

function formatMarks(marks: number): string {
  return Number.isInteger(marks)
    ? String(marks)
    : Number(marks.toFixed(2)).toString();
}

function formatDuration(elapsedSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(elapsedSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatSubmittedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function safeExternalUrl(url: string | null): string | null {
  if (!url) {
    return null;
  }

  return url.startsWith("https://") || url.startsWith("http://") ? url : null;
}

export function SubmissionDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading submission" className="space-y-8">
      <div className="rounded-[24px] border border-border bg-card p-5 shadow-[var(--shadow-capsule)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="h-3.5 w-32 animate-pulse rounded bg-muted" />
            <div className="h-7 w-56 animate-pulse rounded bg-muted" />
          </div>
          <div className="h-11 w-28 animate-pulse rounded-full bg-muted" />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {["stat-0", "stat-1", "stat-2", "stat-3"].map((key) => (
            <div
              key={key}
              className="rounded-2xl border border-border bg-background/60 px-4 py-3"
            >
              <div className="h-3 w-14 animate-pulse rounded bg-muted" />
              <div className="mt-2 h-6 w-10 animate-pulse rounded bg-muted" />
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-2.5">
          <div className="h-10 w-28 animate-pulse rounded-full bg-muted" />
          <div className="h-10 w-28 animate-pulse rounded-full bg-muted" />
          <div className="h-10 w-24 animate-pulse rounded-full bg-muted" />
        </div>
      </div>

      <div className="space-y-4">
        <div className="h-5 w-28 animate-pulse rounded bg-muted" />
        {["q-0", "q-1", "q-2"].map((key) => (
          <div
            key={key}
            className="rounded-[24px] border border-border bg-card p-5 sm:p-6"
          >
            <div className="flex items-center gap-2.5">
              <div className="size-6 animate-pulse rounded-full bg-muted" />
              <div className="h-4 w-48 animate-pulse rounded bg-muted" />
            </div>
            <div className="mt-4 h-4 w-full animate-pulse rounded bg-muted" />
            <div className="mt-2 h-4 w-4/5 animate-pulse rounded bg-muted" />
            <div className="mt-4 space-y-2">
              <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
              <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
              <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
              <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SignedOutNotice({ submissionId }: { submissionId: string }) {
  const [signInOpen, setSignInOpen] = useState(false);

  return (
    <>
      <section className="rounded-[24px] border border-border bg-card p-6 shadow-[var(--shadow-capsule)] sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Sign in to view this submission
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Submissions are private to your account.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              playTapPop();
              setSignInOpen(true);
            }}
            className={buttonVariants({
              variant: "default",
              className: "h-10 gap-2.5 rounded-full px-5 text-sm font-medium",
            })}
          >
            <span>Sign in</span>
          </button>

          <Link
            href="/submissions"
            onClick={() => playTickSoft()}
            className={buttonVariants({
              variant: "outline",
              className: "h-10 rounded-full px-5 text-sm font-medium",
            })}
          >
            Submissions
          </Link>
        </div>
      </section>

      <GoogleSignInModal
        isOpen={signInOpen}
        onOpenChange={setSignInOpen}
        callbackPath={`/submissions/${submissionId}`}
        heading="Sign in to view submission"
        description="Submissions are private to your account. Continue with Google to open it."
      />
    </>
  );
}

function OutcomeBadge({
  outcome,
}: {
  outcome: "correct" | "wrong" | "skipped";
}) {
  if (outcome === "correct") {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-correct/50 bg-correct-surface text-correct-foreground"
      >
        <Check className="size-3.5" strokeWidth={2.5} />
      </span>
    );
  }

  if (outcome === "wrong") {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-incorrect/50 bg-incorrect-surface text-incorrect-foreground"
      >
        <X className="size-3.5" strokeWidth={2.5} />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground"
    >
      <Minus className="size-3.5" strokeWidth={2.5} />
    </span>
  );
}

function outcomeLabel(outcome: "correct" | "wrong" | "skipped"): {
  text: string;
  className: string;
} {
  if (outcome === "correct") {
    return { text: "Correct", className: "text-correct-foreground" };
  }
  if (outcome === "wrong") {
    return { text: "Wrong", className: "text-incorrect-foreground" };
  }
  return { text: "Skipped", className: "text-muted-foreground" };
}

function UserSubmissionDetailView({ submissionId }: { submissionId: string }) {
  const trpc = useTRPC();
  const query = useQuery(
    trpc.submissions.getById.queryOptions(
      { id: submissionId },
      { gcTime: 0, retry: false, staleTime: 0 },
    ),
  );

  if (query.isPending) {
    return <SubmissionDetailSkeleton />;
  }

  if (query.isError) {
    const isNotFound = query.error.data?.code === "NOT_FOUND";

    return (
      <section className="rounded-[24px] border border-border bg-card p-6 shadow-[var(--shadow-capsule)] sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {isNotFound
            ? "Submission not found."
            : "Couldn’t load this submission."}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {isNotFound
            ? "It may have been removed or belong to another account."
            : "Check your connection and try again."}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {!isNotFound ? (
            <button
              type="button"
              onClick={() => {
                playTapPop();
                void query.refetch();
              }}
              className={buttonVariants({
                variant: "default",
                className: "h-10 rounded-full px-5 text-sm font-medium",
              })}
            >
              Try again
            </button>
          ) : null}

          <Link
            href="/submissions"
            onClick={() => playTickSoft()}
            className={buttonVariants({
              variant: isNotFound ? "default" : "outline",
              className: "h-10 rounded-full px-5 text-sm font-medium",
            })}
          >
            Submissions
          </Link>

          {isNotFound ? (
            <Link
              href="/quizes"
              onClick={() => playTickSoft()}
              className={buttonVariants({
                variant: "outline",
                className: "h-10 rounded-full px-5 text-sm font-medium",
              })}
            >
              Quizes
            </Link>
          ) : null}
        </div>
      </section>
    );
  }

  const submission = query.data;
  const { result } = submission;
  const submittedLabel = formatSubmittedAt(submission.submittedAt);

  return (
    <div className="space-y-8">
      <section className="rounded-[24px] border border-border bg-card p-5 shadow-[var(--shadow-capsule)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            {submittedLabel ? (
              <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                {submittedLabel}
              </p>
            ) : null}
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {submission.quizSet.name}
            </h1>
          </div>

          <div
            aria-label={`Score ${formatMarks(submission.score)} out of ${submission.maxScore}`}
            className="inline-flex shrink-0 items-baseline gap-1.5 rounded-full border border-border bg-background/80 px-4 py-2 tabular-nums"
          >
            <span className="text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
              {formatMarks(submission.score)}
            </span>
            <span className="text-sm font-medium text-muted-foreground">
              / {submission.maxScore}
            </span>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-border bg-background/60 px-4 py-3">
            <dt className="text-xs font-medium text-muted-foreground">
              Correct
            </dt>
            <dd className="mt-1 text-xl font-bold text-correct-foreground tabular-nums">
              {result.correctCount}
            </dd>
          </div>
          <div className="rounded-2xl border border-border bg-background/60 px-4 py-3">
            <dt className="text-xs font-medium text-muted-foreground">Wrong</dt>
            <dd className="mt-1 text-xl font-bold text-incorrect-foreground tabular-nums">
              {result.wrongCount}
            </dd>
          </div>
          <div className="rounded-2xl border border-border bg-background/60 px-4 py-3">
            <dt className="text-xs font-medium text-muted-foreground">
              Skipped
            </dt>
            <dd className="mt-1 text-xl font-bold text-foreground tabular-nums">
              {result.skippedCount}
            </dd>
          </div>
          <div className="rounded-2xl border border-border bg-background/60 px-4 py-3">
            <dt className="text-xs font-medium text-muted-foreground">Time</dt>
            <dd className="mt-1 text-xl font-bold text-foreground tabular-nums">
              {formatDuration(result.elapsedSeconds)}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <Link
            href={`/${submission.quizSet.id}`}
            onClick={() => playTapPop()}
            className={buttonVariants({
              variant: "default",
              className: "h-10 gap-2 rounded-full px-5 text-sm font-medium",
            })}
          >
            <RotateCcw className="size-4" />
            <span>Retake</span>
          </Link>

          <Link
            href="/submissions"
            onClick={() => playTickSoft()}
            className={buttonVariants({
              variant: "outline",
              className: "h-10 rounded-full px-5 text-sm font-medium",
            })}
          >
            Submissions
          </Link>

          <Link
            href="/quizes"
            onClick={() => playTickSoft()}
            className={buttonVariants({
              variant: "outline",
              className: "h-10 gap-1.5 rounded-full px-5 text-sm font-medium",
            })}
          >
            <span>Quizes</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="questions-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="questions-heading"
            className="text-sm font-semibold tracking-tight text-foreground sm:text-base"
          >
            Questions
          </h2>
          <span className="text-xs font-medium text-muted-foreground tabular-nums sm:text-sm">
            {result.totalQuestions}
          </span>
        </div>

        <ol className="space-y-4">
          {result.results.map((item, questionIndex) => {
            const status = outcomeLabel(item.outcome);
            const statements = isStatementList(item.statements_or_pairs)
              ? item.statements_or_pairs
              : null;
            const pairs = isPairList(item.statements_or_pairs)
              ? item.statements_or_pairs
              : null;
            const selectedSet = new Set(item.selectedOptionIds);
            const correctSet = new Set(item.correctOptionIds);
            const sourceHref = safeExternalUrl(item.source_url);

            return (
              <li
                key={item.id}
                className="rounded-[24px] border border-border bg-card p-5 shadow-[var(--shadow-capsule)] sm:p-6"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground sm:text-[13px]">
                  <OutcomeBadge outcome={item.outcome} />
                  <span className="font-semibold text-foreground tabular-nums">
                    Q{questionIndex + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-semibold ${status.className}`}>
                    {status.text}
                  </span>
                  {item.type === "map" ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Map</span>
                    </>
                  ) : null}
                  {item.news_month ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{item.news_month}</span>
                    </>
                  ) : null}
                </div>

                {statements && statements.length > 0 ? (
                  <ol className="mt-4 space-y-2 rounded-2xl border border-border bg-background/60 p-4 text-sm leading-relaxed text-foreground">
                    {statements.map((statement, statementIndex) => (
                      <li
                        key={`${item.id}-stmt-${statementIndex}`}
                        className="flex gap-2.5"
                      >
                        <span className="shrink-0 font-semibold text-muted-foreground tabular-nums">
                          {statementIndex + 1}.
                        </span>
                        <span>{statement}</span>
                      </li>
                    ))}
                  </ol>
                ) : null}

                {pairs && pairs.length > 0 ? (
                  <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-background/60">
                    <div className="divide-y divide-border text-sm">
                      {pairs.map((pair, pairIndex) => (
                        <div
                          key={`${item.id}-pair-${pairIndex}`}
                          className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-2 sm:gap-4"
                        >
                          <span className="font-medium text-foreground">
                            {pair.left}
                          </span>
                          <span className="text-muted-foreground">
                            {pair.right}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <p className="mt-4 text-[15px] leading-relaxed font-medium text-foreground sm:text-base">
                  {item.question}
                </p>

                <ul className="mt-3 space-y-2">
                  {item.options.map((option, optionIndex) => {
                    const isSelected = selectedSet.has(option.id);
                    const isCorrect = correctSet.has(option.id);
                    const letter =
                      optionIndex < 26
                        ? String.fromCharCode(65 + optionIndex)
                        : String(optionIndex + 1);

                    let rowStyle = "border-border bg-card text-foreground";
                    let badgeStyle =
                      "border-border bg-background text-muted-foreground";

                    if (isCorrect) {
                      rowStyle =
                        "border-correct/50 bg-correct-surface text-correct-foreground";
                      badgeStyle =
                        "border-correct/50 bg-background/70 text-correct-foreground";
                    } else if (isSelected) {
                      rowStyle =
                        "border-incorrect/50 bg-incorrect-surface text-incorrect-foreground";
                      badgeStyle =
                        "border-incorrect/50 bg-background/70 text-incorrect-foreground";
                    }

                    return (
                      <li
                        key={option.id}
                        className={`flex items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed ${rowStyle}`}
                      >
                        <span
                          className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold tabular-nums ${badgeStyle}`}
                        >
                          {letter}
                        </span>

                        <span className="min-w-0 flex-1 pt-0.5">
                          {option.label}
                        </span>

                        {isCorrect || isSelected ? (
                          <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-semibold">
                            {isCorrect ? (
                              <>
                                <Check className="size-3.5" strokeWidth={2.5} />
                                <span>
                                  {isSelected ? "Your answer" : "Correct"}
                                </span>
                              </>
                            ) : (
                              <>
                                <X className="size-3.5" strokeWidth={2.5} />
                                <span>Your answer</span>
                              </>
                            )}
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>

                {item.explanation.trim().length > 0 || sourceHref ? (
                  <div className="mt-4 space-y-2.5 rounded-2xl border border-border bg-background/50 px-4 py-3.5 text-sm">
                    {item.explanation.trim().length > 0 ? (
                      <div>
                        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          Explanation
                        </p>
                        <p className="mt-1 leading-relaxed text-foreground/90">
                          {item.explanation}
                        </p>
                      </div>
                    ) : null}

                    {sourceHref ? (
                      <a
                        href={sourceHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-accent hover:underline"
                      >
                        <span>Source</span>
                        <ExternalLink className="size-3" />
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

export function SubmissionDetail({ submissionId }: { submissionId: string }) {
  const { data: session, isPending: loadingSession } = authClient.useSession();
  const [sessionResolved, setSessionResolved] = useState(false);

  if (!loadingSession && !sessionResolved) {
    setSessionResolved(true);
  }

  if (!sessionResolved || loadingSession) {
    return <SubmissionDetailSkeleton />;
  }

  if (!session?.user) {
    return <SignedOutNotice submissionId={submissionId} />;
  }

  return (
    <UserSubmissionDetailView
      key={`${session.user.id}:${submissionId}`}
      submissionId={submissionId}
    />
  );
}
