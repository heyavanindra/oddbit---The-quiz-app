"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { ButtonWipeContent } from "@/components/ui/button-wipe-content";
import { authClient } from "@/features/auth/client";
import { GoogleSignInModal } from "@/features/auth/components/google-sign-in-modal";
import { playTapPop } from "@/lib/sound-effects";
import { useTRPC } from "@/trpc/client";

function formatMarks(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function formatSubmittedAt(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function SubmissionsList() {
  const { data: session, isPending: loadingSession } = authClient.useSession();
  const [sessionResolved, setSessionResolved] = useState(false);

  if (!loadingSession && !sessionResolved) {
    setSessionResolved(true);
  }

  if (!sessionResolved) {
    return <SubmissionsSkeleton />;
  }

  if (!session?.user) {
    return <SignedOutNotice />;
  }

  return <UserSubmissions key={session.user.id} />;
}

function SubmissionsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading submissions"
      className="mt-6 space-y-2.5"
    >
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-[76px] animate-pulse rounded-[20px] border border-border bg-card"
        />
      ))}
    </div>
  );
}

function SignedOutNotice() {
  const [signInOpen, setSignInOpen] = useState(false);

  return (
    <>
      <div className="mt-6 rounded-[24px] border border-border bg-card p-6 shadow-[var(--shadow-capsule)]">
        <p className="text-[15px] text-muted-foreground">
          Sign in to view your submissions.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              playTapPop();
              setSignInOpen(true);
            }}
            className={buttonVariants({
              variant: "cta",
              className:
                "h-11 cursor-pointer gap-2.5 px-5 text-[14.5px] active:scale-[0.97]",
            })}
          >
            <ButtonWipeContent>
              <span>Sign in</span>
            </ButtonWipeContent>
          </button>

          <Link
            href="/quizes"
            onClick={() => playTapPop()}
            className={buttonVariants({
              variant: "outline",
              className: "h-11 rounded-full px-5 text-[14.5px] font-semibold",
            })}
          >
            Quizes
          </Link>
        </div>
      </div>

      <GoogleSignInModal
        isOpen={signInOpen}
        onOpenChange={setSignInOpen}
        callbackPath="/submissions"
        heading="Sign in to Oddbit"
        description="Continue with Google to view your saved submissions."
      />
    </>
  );
}

function UserSubmissions() {
  const trpc = useTRPC();
  const query = useQuery(
    trpc.submissions.list.queryOptions(undefined, {
      gcTime: 0,
      retry: false,
      staleTime: 0,
    }),
  );

  if (query.isPending) {
    return <SubmissionsSkeleton />;
  }

  if (query.isError) {
    return (
      <div className="mt-6 rounded-[24px] border border-border bg-card p-6 shadow-[var(--shadow-capsule)]">
        <p role="alert" className="text-[15px] text-muted-foreground">
          Couldn’t load submissions.
        </p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          className={buttonVariants({
            variant: "outline",
            className: "mt-4 h-10 cursor-pointer rounded-full px-5",
          })}
        >
          {query.isFetching ? "Retrying…" : "Try again"}
        </button>
      </div>
    );
  }

  const submissions = query.data;
  if (submissions.length === 0) {
    return (
      <div className="mt-6 rounded-[24px] border border-border bg-card p-6 shadow-[var(--shadow-capsule)]">
        <p className="text-[15px] text-muted-foreground">No submissions yet.</p>
        <Link
          href="/quizes"
          onClick={() => playTapPop()}
          className={buttonVariants({
            variant: "primary",
            className: "mt-4 h-10 px-5 text-[14px]",
          })}
        >
          Quizes
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mt-2 text-[13px] text-muted-foreground tabular-nums">
        {submissions.length}{" "}
        {submissions.length === 1 ? "submission" : "submissions"}
      </p>

      <ul className="mt-5 space-y-2.5">
        {submissions.map((submission) => (
          <li key={submission.id}>
            <Link
              href={`/submissions/${submission.id}`}
              onClick={() => playTapPop()}
              className="group flex items-center justify-between gap-4 rounded-[20px] border border-border bg-card px-4 py-4 shadow-[var(--shadow-capsule)] transition-[border-color,transform] duration-150 ease-[var(--ease-out)] hover:border-foreground/25 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15.5px] font-bold tracking-[-0.02em] text-foreground sm:text-[16px]">
                  {submission.quizSet.name}
                </p>
                <time
                  dateTime={submission.submittedAt}
                  className="mt-1 block text-[12.5px] text-muted-foreground tabular-nums"
                >
                  {formatSubmittedAt(submission.submittedAt)}
                </time>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <div className="inline-flex items-baseline gap-1 rounded-xl border border-border bg-background px-3 py-1.5 tabular-nums">
                  <span className="text-[16px] leading-none font-bold tracking-[-0.02em] text-foreground">
                    {formatMarks(submission.score)}
                  </span>
                  <span className="text-[12.5px] font-semibold text-muted-foreground">
                    / {submission.maxScore}
                  </span>
                </div>

                <ChevronRight
                  aria-hidden
                  className="size-4 text-muted-foreground transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transform-none"
                  strokeWidth={2}
                />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
