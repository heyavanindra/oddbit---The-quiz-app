import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getQuizAccessContext } from "@/lib/auth-session";
import { getPublicPracticeQuiz } from "@/lib/practice-repository";
import type { PublicPracticeQuiz } from "@/lib/quiz-types";
import { PracticeQuizPlayer } from "@/components/quiz/practice-quiz-player";

export const metadata: Metadata = {
  title: "Practice Quiz | Oddbit",
};

async function PracticeQuizRouteContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const access = await getQuizAccessContext();

  let quiz: PublicPracticeQuiz | null = null;
  try {
    const { getPublicQuizFromDb } = await import("@/lib/quiz-repository");
    quiz = await getPublicQuizFromDb(slug, access);
  } catch {
    // Fallback to static JSON when SQLite is unavailable
  }

  if (!quiz) {
    quiz = getPublicPracticeQuiz(slug, access);
  }

  if (!quiz) {
    notFound();
  }

  return <PracticeQuizPlayer quizSlug={slug} initialQuiz={quiz} />;
}

export default function PracticeQuizDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <PracticeQuizRouteContent params={params} />
    </Suspense>
  );
}
