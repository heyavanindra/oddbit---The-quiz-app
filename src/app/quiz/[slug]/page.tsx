import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getQuizAccessContext } from "@/lib/auth-session";
import { getPublicQuizFromDb } from "@/lib/quiz-repository";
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
  const quiz = await getPublicQuizFromDb(slug, access);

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
