import { Suspense } from "react";
import { QuizPlayer } from "@/components/quiz/quiz-player";

async function QuizPageContent({
  params,
}: {
  params: Promise<{ quizid: string }>;
}) {
  const { quizid } = await params;
  return <QuizPlayer quizId={quizid} />;
}

export default function QuizPage({
  params,
}: {
  params: Promise<{ quizid: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">
          Loading quiz...
        </div>
      }
    >
      <QuizPageContent params={params} />
    </Suspense>
  );
}
