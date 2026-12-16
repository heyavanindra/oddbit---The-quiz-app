import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getQuizAccessContext } from "@/features/auth/session";
import { getPublicQuizFromDb } from "@/features/quiz/server/repository";
import { PracticeQuizPlayer } from "@/features/quiz/components/practice-quiz-player";

export const metadata: Metadata = {
  title: "Practice Quiz | Oddbit",
};

export default async function PracticeQuizDetailPage({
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

  return <PracticeQuizPlayer key={quiz.revision} quiz={quiz} />;
}
