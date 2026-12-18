import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { LiveQuizPlayer } from "@/features/quiz/components/live-quiz-player";
import { TRPCReactProvider } from "@/trpc/client";

export const metadata: Metadata = {
  title: "Practice Quiz | Oddbit",
};

export default async function QuizPage({ params }: PageProps<"/[quizId]">) {
  const { quizId } = await params;
  const parsedId = z.uuid().safeParse(quizId);
  if (!parsedId.success) notFound();

  return (
    <TRPCReactProvider>
      <LiveQuizPlayer key={parsedId.data} quizId={parsedId.data} />
    </TRPCReactProvider>
  );
}
