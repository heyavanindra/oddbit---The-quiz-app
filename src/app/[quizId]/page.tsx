import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { LiveQuizPlayer } from "@/features/quiz/components/live-quiz-player";
import {
  listQuizContent,
  type PublicQuizContent,
} from "@/features/quiz/server/list-quiz-content";
import { TRPCReactProvider } from "@/trpc/client";

export const metadata: Metadata = {
  title: "Practice Quiz | Oddbit",
};

export default async function QuizPage({ params }: PageProps<"/[quizId]">) {
  const { quizId } = await params;
  const parsedId = z.uuid().safeParse(quizId);
  if (!parsedId.success) notFound();

  let initialContent: PublicQuizContent | null | undefined;
  try {
    initialContent = await listQuizContent({ id: parsedId.data });
  } catch {
    initialContent = undefined;
  }

  return (
    <TRPCReactProvider>
      <LiveQuizPlayer
        key={parsedId.data}
        quizId={parsedId.data}
        initialContent={initialContent}
      />
    </TRPCReactProvider>
  );
}
