import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getQuizAccessContext } from "@/lib/auth-session";
import { listPublicPracticeSets } from "@/lib/practice-repository";
import type { PublicPracticeSetSummary } from "@/lib/quiz-types";
import { PracticeSetsList } from "@/components/quiz/practice-sets-list";

export const metadata: Metadata = {
  title: "Quizes | Oddbit",
};

async function FreeSetsContent() {
  await connection();
  const access = await getQuizAccessContext();

  let dbSets: PublicPracticeSetSummary[] = [];
  try {
    const { listPublicQuizzes } = await import("@/lib/quiz-repository");
    dbSets = await listPublicQuizzes(access);
  } catch {
    // Fallback to static JSON sets when SQLite is unavailable
  }

  const jsonSets = listPublicPracticeSets(access);
  const seenSlugs = new Set(dbSets.map((s) => s.slug));
  const sets = [...dbSets, ...jsonSets.filter((s) => !seenSlugs.has(s.slug))];

  return <PracticeSetsList sets={sets} isLoggedIn={Boolean(access.userId)} />;
}

export default function QuizesPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <FreeSetsContent />
    </Suspense>
  );
}
