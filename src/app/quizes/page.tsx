import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getQuizAccessContext } from "@/lib/auth-session";
import { listPublicQuizzes } from "@/lib/quiz-repository";
import { PracticeSetsList } from "@/components/quiz/practice-sets-list";

export const metadata: Metadata = {
  title: "Quizes | Oddbit",
};

async function FreeSetsContent() {
  await connection();
  const access = await getQuizAccessContext();
  const sets = await listPublicQuizzes(access);

  return <PracticeSetsList sets={sets} isLoggedIn={Boolean(access.userId)} />;
}

export default function QuizesPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <FreeSetsContent />
    </Suspense>
  );
}
