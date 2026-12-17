import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PracticeQuizPlayer } from "@/features/quiz/components/practice-quiz-player";
import { previewQuiz } from "@/features/quiz/preview-quiz";

export const metadata: Metadata = {
  title: "Practice Quiz | Oddbit",
};

export function generateStaticParams() {
  return [{ slug: previewQuiz.id }];
}

export default async function PracticeQuizDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug !== previewQuiz.id) notFound();

  return <PracticeQuizPlayer key={previewQuiz.revision} quiz={previewQuiz} />;
}
