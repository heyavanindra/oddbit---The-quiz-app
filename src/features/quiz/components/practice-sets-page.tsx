import { Suspense } from "react";
import { connection } from "next/server";
import { getQuizAccessContext } from "@/features/auth/session";
import { listPublicQuizzes } from "@/features/quiz/server/repository";
import { PracticeSetsHeader } from "@/features/quiz/components/practice-sets-header";
import { PracticeSetsList } from "@/features/quiz/components/practice-sets-list";

async function FreeSetsContent() {
  await connection();
  const access = await getQuizAccessContext();
  const sets = await listPublicQuizzes(access);

  return <PracticeSetsList sets={sets} isLoggedIn={Boolean(access.userId)} />;
}

export default function QuizesPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PracticeSetsHeader />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
        <h1 className="text-[28px] leading-tight font-bold tracking-[-0.03em] text-foreground sm:text-[34px]">
          Quizes
        </h1>
        <Suspense fallback={<PracticeSetsSkeleton />}>
          <FreeSetsContent />
        </Suspense>
      </main>
    </div>
  );
}

function PracticeSetsSkeleton() {
  return (
    <div role="status" className="mt-6">
      <span className="sr-only">Loading quizes…</span>
      <div
        aria-hidden="true"
        className="grid max-w-[360px] gap-6 motion-safe:animate-pulse sm:max-w-[744px] sm:grid-cols-2 lg:max-w-none lg:grid-cols-3"
      >
        {["flex", "hidden sm:flex", "hidden lg:flex"].map((visibility) => (
          <div
            key={visibility}
            className={`${visibility} min-h-[404px] flex-col rounded-[30px] border border-border bg-card p-5 sm:min-h-[420px]`}
          >
            <div className="flex justify-between">
              <div className="h-8 w-20 rounded-full bg-secondary" />
              <div className="h-8 w-24 rounded-full bg-secondary" />
            </div>
            <div className="mt-6 h-8 w-3/4 rounded-lg bg-secondary" />
            <div className="mt-2 h-4 w-1/2 rounded bg-secondary" />
            <div className="mt-auto h-12 rounded-full bg-secondary" />
          </div>
        ))}
      </div>
    </div>
  );
}
