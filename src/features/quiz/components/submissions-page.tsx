import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PracticeSetsHeader } from "@/features/quiz/components/practice-sets-header";
import { SubmissionsList } from "@/features/quiz/components/submissions-list";

export default function SubmissionsPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PracticeSetsHeader callbackPath="/submissions" />
      <main className="mx-auto w-full max-w-[740px] flex-1 px-4 pt-6 pb-16 sm:px-6 sm:pt-10">
        <Link
          href="/quizes"
          className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" strokeWidth={2.2} />
          <span>Quizes</span>
        </Link>
        <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-[-0.03em] text-foreground sm:text-[34px]">
          Submissions
        </h1>
        <SubmissionsList />
      </main>
    </div>
  );
}
