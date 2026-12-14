import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getPublicPracticeQuiz } from "@/lib/practice-repository";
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
  const quiz = getPublicPracticeQuiz(slug, { hasPaidAccess: false });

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
