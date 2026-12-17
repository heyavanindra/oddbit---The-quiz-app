import { PracticeSetsHeader } from "@/features/quiz/components/practice-sets-header";
import { PracticeSetsList } from "@/features/quiz/components/practice-sets-list";

import { previewQuizSummary } from "@/features/quiz/preview-quiz";

export default function QuizesPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PracticeSetsHeader />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
        <h1 className="text-[28px] leading-tight font-bold tracking-[-0.03em] text-foreground sm:text-[34px]">
          Quizes
        </h1>
        <PracticeSetsList sets={[previewQuizSummary]} />
      </main>
    </div>
  );
}
