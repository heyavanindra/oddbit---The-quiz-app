import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { PracticeQuizSkeleton } from "@/features/quiz/components/practice-quiz-skeleton";

export default function PracticeQuizLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1020px] items-center px-4 sm:px-8">
          <Link
            href="/quizes"
            className="inline-flex h-9 items-center gap-2 rounded-full pr-3 pl-1.5 text-[14px] font-semibold text-foreground transition-colors hover:bg-secondary"
          >
            <ArrowLeft
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
            <LogoMark aria-hidden="true" className="size-[18px]" />
            Quizes
          </Link>
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        <h1 className="sr-only">Practice Quiz</h1>
        <PracticeQuizSkeleton />
      </main>
    </div>
  );
}
